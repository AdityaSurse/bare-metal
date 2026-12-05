import { NextResponse } from "next/server";
import type { StartDailyResponse } from "@/lib/api/types";
import { getPrisma } from "@/lib/db";
import { dailyNumber } from "@/lib/scoring";
import {
  PlayerIdBodySchema,
  buildGuessSummaryItems,
  buildRunSummary,
  ensurePlayer,
  parseJsonBody,
} from "@/lib/server/game-service";
import { getDailyPromptSet } from "@/lib/server/packs";

export async function POST(request: Request): Promise<NextResponse> {
  const parsed = await parseJsonBody(request, PlayerIdBodySchema);
  if (!parsed.ok) return parsed.response;

  const { playerId } = parsed.data;
  const today = dailyNumber(new Date());
  const runKey = String(today);
  const prompts = getDailyPromptSet(today);

  await ensurePlayer(playerId);
  const db = getPrisma();

  const run = await db.run.upsert({
    where: {
      playerId_mode_runKey: {
        playerId,
        mode: "daily",
        runKey,
      },
    },
    create: {
      playerId,
      mode: "daily",
      runKey,
    },
    update: {},
    include: {
      guesses: { orderBy: { slot: "asc" } },
    },
  });

  if (run.finishedAt !== null) {
    const payload: StartDailyResponse = {
      alreadyPlayed: true,
      summary: buildRunSummary(run.score, run.guesses, prompts, {
        dailyNumber: today,
      }),
    };
    return NextResponse.json(payload);
  }

  const payload: StartDailyResponse = {
    alreadyPlayed: false,
    runId: run.id,
    dailyNumber: today,
    score: run.score,
    nextSlot: run.guesses.length,
    guesses: buildGuessSummaryItems(run.guesses, prompts),
  };

  return NextResponse.json(payload);
}
