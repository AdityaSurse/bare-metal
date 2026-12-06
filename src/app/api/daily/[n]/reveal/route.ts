import { NextResponse } from "next/server";
import { z } from "zod";
import type { RevealPromptItem, RevealResponse } from "@/lib/api/types";
import { getPrisma } from "@/lib/db";
import { dailyNumber, resolveTier, type TierIndex } from "@/lib/scoring";
import { errorResponse } from "@/lib/server/game-service";
import { getDailyPromptSet } from "@/lib/server/packs";

export const dynamic = "force-dynamic";

const DayParamSchema = z.coerce.number().int().min(1);
const PlayerQuerySchema = z.string().uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ n: string }> }
): Promise<NextResponse> {
  const { n } = await context.params;
  const parsedDay = DayParamSchema.safeParse(n);
  if (!parsedDay.success) {
    return errorResponse(400, "Invalid daily number.");
  }

  const today = dailyNumber(new Date());
  const dayNum = parsedDay.data;
  if (dayNum > today) {
    return errorResponse(404, "Daily teardown not released yet.");
  }

  const url = new URL(request.url);
  const playerIdParam = url.searchParams.get("playerId");
  const parsedPlayer = PlayerQuerySchema.safeParse(playerIdParam);
  if (!parsedPlayer.success) {
    return errorResponse(400, "Valid playerId query parameter is required.");
  }

  const db = getPrisma();
  const run = await db.run.findUnique({
    where: {
      playerId_mode_runKey: {
        playerId: parsedPlayer.data,
        mode: "daily",
        runKey: String(dayNum),
      },
    },
  });

  if (!run || run.finishedAt === null) {
    return errorResponse(
      403,
      "Finish this daily teardown before viewing the reveal."
    );
  }

  const prompts = getDailyPromptSet(dayNum);
  const promptIds = prompts.map((p) => p.id);

  const [promptStats, pickStats] = await Promise.all([
    db.promptStat.findMany({ where: { promptId: { in: promptIds } } }),
    db.pickStat.findMany({
      where: { promptId: { in: promptIds } },
      orderBy: [{ count: "desc" }, { answerId: "asc" }],
    }),
  ]);

  const totalByPrompt = new Map(
    promptStats.map((s) => [s.promptId, s.totalPicks])
  );

  const revealPrompts: RevealPromptItem[] = prompts.map((prompt, slot) => {
    const totalPicks = totalByPrompt.get(prompt.id) ?? 0;
    const promptPickRows = pickStats.filter((p) => p.promptId === prompt.id);
    const answerPicks: Record<string, number> = {};
    for (const row of promptPickRows) {
      answerPicks[row.answerId] = row.count;
    }

    const top5 = promptPickRows.slice(0, 5).map((stat) => {
      const answer = prompt.answers.find((a) => a.id === stat.answerId);
      const tierIndex: TierIndex = answer
        ? resolveTier(answer, { totalPicks, answerPicks })
        : 0;

      return {
        answerId: stat.answerId,
        display: answer?.display ?? stat.answerId,
        count: stat.count,
        pickPct:
          totalPicks > 0
            ? Number(((stat.count / totalPicks) * 100).toFixed(1))
            : 0,
        tierIndex,
      };
    });

    return {
      slot,
      promptId: prompt.id,
      promptText: prompt.text,
      totalPicks,
      topAnswers: top5,
    };
  });

  const payload: RevealResponse = {
    dailyNumber: dayNum,
    prompts: revealPrompts,
  };

  return NextResponse.json(payload);
}
