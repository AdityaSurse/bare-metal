import { NextResponse } from "next/server";
import type { FinishDailyResponse } from "@/lib/api/types";
import { getPrisma } from "@/lib/db";
import { dailyNumber } from "@/lib/scoring";
import {
  PlayerIdBodySchema,
  buildRunSummary,
  errorResponse,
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
  const db = getPrisma();

  const existing = await db.run.findUnique({
    where: {
      playerId_mode_runKey: {
        playerId,
        mode: "daily",
        runKey,
      },
    },
    include: {
      guesses: { orderBy: { slot: "asc" } },
    },
  });

  if (!existing) {
    return errorResponse(404, "Daily run not found.");
  }

  if (existing.guesses.length < 7) {
    return errorResponse(
      400,
      "All 7 prompts must be submitted before finishing."
    );
  }

  const finished =
    existing.finishedAt !== null
      ? existing
      : await db.run.update({
          where: { id: existing.id },
          data: { finishedAt: new Date() },
          include: {
            guesses: { orderBy: { slot: "asc" } },
          },
        });

  const payload: FinishDailyResponse = buildRunSummary(
    finished.score,
    finished.guesses,
    prompts,
    { dailyNumber: today }
  );

  return NextResponse.json(payload);
}
