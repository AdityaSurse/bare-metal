import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import type {
  BestAnswerSummary,
  GuessSummaryItem,
  RunSummary,
  SubmitGuessRequest,
  SubmitGuessResponse,
} from "@/lib/api/types";
import { getPrisma } from "@/lib/db";
import {
  MIN_LIVE_PICKS,
  TIER_NAMES,
  depthNm,
  formatDepth,
  scoreGuess,
  zoneForDepth,
  type Prompt,
  type PromptPickStats,
  type TierIndex,
} from "@/lib/scoring";
import { submitRateLimiter } from "./rate-limit";

export const MAX_GUESS_LENGTH = 60;
export const MAX_CLIENT_ELAPSED_MS = 26_000;

export const PlayerIdBodySchema = z.object({
  playerId: z.string().uuid(),
});

export const SubmitGuessBodySchema = z.object({
  playerId: z.string().uuid(),
  slot: z.number().int().min(0).max(6),
  guess: z.string(),
  clientElapsedMs: z.number().finite().min(0),
});

export function errorResponse(status: number, error: string): NextResponse {
  return NextResponse.json({ error }, { status });
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      ok: false,
      response: errorResponse(400, "Invalid JSON request body."),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: errorResponse(
        400,
        parsed.error.issues[0]?.message ?? "Invalid request payload."
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

export async function ensurePlayer(playerId: string): Promise<void> {
  const db = getPrisma();
  await db.player.upsert({
    where: { id: playerId },
    create: { id: playerId },
    update: { lastSeenAt: new Date() },
  });
}

interface StoredGuess {
  slot: number;
  promptId: string;
  answerId: string | null;
  tierIndex: number | null;
  points: number;
}

export function buildGuessSummaryItems(
  guesses: readonly StoredGuess[],
  prompts: readonly Prompt[]
): GuessSummaryItem[] {
  const promptMap = new Map(prompts.map((p) => [p.id, p]));

  return guesses.map((g) => {
    const prompt = promptMap.get(g.promptId) ?? prompts[g.slot];
    const answer =
      g.answerId && prompt
        ? prompt.answers.find((a) => a.id === g.answerId)
        : undefined;
    const tierIndex =
      g.tierIndex !== null && g.tierIndex >= 0 && g.tierIndex <= 5
        ? (g.tierIndex as TierIndex)
        : null;

    return {
      slot: g.slot,
      promptId: g.promptId,
      promptText: prompt?.text ?? g.promptId,
      display: answer?.display ?? null,
      tierIndex,
      tierName: tierIndex !== null ? TIER_NAMES[tierIndex] : null,
      points: g.points,
      timedOut: g.answerId === null,
    };
  });
}

export function buildRunSummary(
  score: number,
  guesses: readonly StoredGuess[],
  prompts: readonly Prompt[],
  meta: { dailyNumber?: number; seed?: number }
): RunSummary {
  const items = buildGuessSummaryItems(guesses, prompts);
  const nm = depthNm(score);
  const zone = zoneForDepth(nm);

  let bestAnswer: BestAnswerSummary | null = null;
  for (const item of items) {
    if (
      item.display !== null &&
      item.tierIndex !== null &&
      item.tierName !== null &&
      (bestAnswer === null || item.points > bestAnswer.points)
    ) {
      bestAnswer = {
        slot: item.slot,
        promptId: item.promptId,
        display: item.display,
        tierIndex: item.tierIndex,
        tierName: item.tierName,
        points: item.points,
      };
    }
  }

  return {
    ...meta,
    score,
    depthNm: nm,
    depthFormatted: formatDepth(nm),
    zone,
    guesses: items,
    bestAnswer,
  };
}

interface HandleSubmitParams {
  mode: "daily" | "unlimited";
  runKey: string;
  prompts: readonly Prompt[];
  body: SubmitGuessRequest;
  requireExistingRun: boolean;
  allowReplayOnSlot0: boolean;
}

export async function handleSubmitGuess({
  mode,
  runKey,
  prompts,
  body,
  requireExistingRun,
  allowReplayOnSlot0,
}: HandleSubmitParams): Promise<NextResponse> {
  const rate = await submitRateLimiter.consume(body.playerId);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  const db = getPrisma();
  await ensurePlayer(body.playerId);

  let run = await db.run.findUnique({
    where: {
      playerId_mode_runKey: {
        playerId: body.playerId,
        mode,
        runKey,
      },
    },
    include: {
      guesses: { orderBy: { slot: "asc" } },
    },
  });

  if (!run) {
    if (requireExistingRun) {
      return errorResponse(
        404,
        "Run not started. Call /api/daily/start first."
      );
    }
    run = await db.run.create({
      data: {
        playerId: body.playerId,
        mode,
        runKey,
      },
      include: {
        guesses: { orderBy: { slot: "asc" } },
      },
    });
  } else if (run.finishedAt !== null || run.guesses.length >= 7) {
    if (allowReplayOnSlot0 && body.slot === 0) {
      run = await db.$transaction(async (tx) => {
        await tx.guess.deleteMany({ where: { runId: run!.id } });
        return tx.run.update({
          where: { id: run!.id },
          data: {
            score: 0,
            finishedAt: null,
            startedAt: new Date(),
          },
          include: {
            guesses: { orderBy: { slot: "asc" } },
          },
        });
      });
    } else {
      return errorResponse(
        409,
        mode === "daily"
          ? "Daily run already finished."
          : "Run already finished. Submit slot 0 to replay."
      );
    }
  }

  if (run.guesses.some((g) => g.slot === body.slot)) {
    return errorResponse(409, "Slot already scored.");
  }

  if (body.slot !== run.guesses.length) {
    return errorResponse(400, "Slot out of order.");
  }

  const prompt = prompts[body.slot];
  if (!prompt) {
    return errorResponse(400, "Invalid prompt slot.");
  }

  const trimmedGuess = body.guess.trim().slice(0, MAX_GUESS_LENGTH);

  if (
    body.clientElapsedMs > MAX_CLIENT_ELAPSED_MS ||
    trimmedGuess.length === 0
  ) {
    try {
      const updatedRun = await db.$transaction(async (tx) => {
        await tx.guess.create({
          data: {
            runId: run!.id,
            promptId: prompt.id,
            slot: body.slot,
            raw: trimmedGuess,
            answerId: null,
            tierIndex: null,
            points: 0,
          },
        });

        if (mode === "unlimited" && body.slot === 6) {
          return tx.run.update({
            where: { id: run!.id },
            data: { finishedAt: new Date() },
          });
        }
        return run!;
      });

      const nm = depthNm(updatedRun.score);
      const payload: SubmitGuessResponse = {
        status: "timeout",
        display: null,
        tierIndex: null,
        tierName: null,
        points: 0,
        runScore: updatedRun.score,
        depthNm: nm,
        zone: zoneForDepth(nm),
      };
      return NextResponse.json(payload);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return errorResponse(409, "Slot already scored.");
      }
      throw error;
    }
  }

  const [promptStat, pickStats] = await Promise.all([
    db.promptStat.findUnique({ where: { promptId: prompt.id } }),
    db.pickStat.findMany({ where: { promptId: prompt.id } }),
  ]);

  const stats: PromptPickStats = {
    totalPicks: promptStat?.totalPicks ?? 0,
    answerPicks: Object.fromEntries(
      pickStats.map((s) => [s.answerId, s.count])
    ),
  };

  const scored = scoreGuess(prompt, trimmedGuess, stats);
  if (scored.status === "invalid" || scored.status === "ambiguous") {
    const payload: SubmitGuessResponse = { status: scored.status };
    return NextResponse.json(payload);
  }

  try {
    const txResult = await db.$transaction(async (tx) => {
      await tx.guess.create({
        data: {
          runId: run!.id,
          promptId: prompt.id,
          slot: body.slot,
          raw: trimmedGuess,
          answerId: scored.answerId,
          tierIndex: scored.tierIndex,
          points: scored.points,
        },
      });

      const updatedRun = await tx.run.update({
        where: { id: run!.id },
        data: {
          score: { increment: scored.points },
          ...(mode === "unlimited" && body.slot === 6
            ? { finishedAt: new Date() }
            : {}),
        },
      });

      const updatedPick = await tx.pickStat.upsert({
        where: {
          promptId_answerId: {
            promptId: prompt.id,
            answerId: scored.answerId,
          },
        },
        create: {
          promptId: prompt.id,
          answerId: scored.answerId,
          count: 1,
        },
        update: {
          count: { increment: 1 },
        },
      });

      const updatedPromptStat = await tx.promptStat.upsert({
        where: { promptId: prompt.id },
        create: { promptId: prompt.id, totalPicks: 1 },
        update: { totalPicks: { increment: 1 } },
      });

      return { updatedRun, updatedPick, updatedPromptStat };
    });

    const nm = depthNm(txResult.updatedRun.score);
    const zone = zoneForDepth(nm);
    const totalPicks = txResult.updatedPromptStat.totalPicks;
    const pickRatePct =
      totalPicks >= MIN_LIVE_PICKS
        ? Number(((txResult.updatedPick.count / totalPicks) * 100).toFixed(1))
        : undefined;

    const payload: SubmitGuessResponse = {
      status: "scored",
      display: scored.display,
      tierIndex: scored.tierIndex,
      tierName: scored.tier,
      points: scored.points,
      runScore: txResult.updatedRun.score,
      depthNm: nm,
      zone,
      ...(pickRatePct !== undefined ? { pickRatePct } : {}),
    };

    return NextResponse.json(payload);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return errorResponse(409, "Slot already scored.");
    }
    throw error;
  }
}
