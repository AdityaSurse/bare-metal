import { NextResponse } from "next/server";
import { z } from "zod";
import type {
  PlayerDailyHistoryItem,
  PlayerStatsResponse,
} from "@/lib/api/types";
import { getPrisma } from "@/lib/db";
import { dailyNumber, depthNm, zoneForDepth } from "@/lib/scoring";
import { errorResponse } from "@/lib/server/game-service";

export const dynamic = "force-dynamic";

const PlayerIdSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await context.params;
  const parsed = PlayerIdSchema.safeParse(id);
  if (!parsed.success) {
    return errorResponse(400, "Invalid player UUID.");
  }

  const db = getPrisma();
  const runs = await db.run.findMany({
    where: {
      playerId: parsed.data,
      mode: "daily",
      finishedAt: { not: null },
    },
    orderBy: { startedAt: "asc" },
  });

  const dailyHistory: PlayerDailyHistoryItem[] = [];
  for (const run of runs) {
    const day = Number(run.runKey);
    if (!Number.isInteger(day) || day < 1) continue;
    const nm = depthNm(run.score);
    const zone = zoneForDepth(nm).zone;
    dailyHistory.push({
      dailyNumber: day,
      score: run.score,
      depthNm: nm,
      zone,
    });
  }

  dailyHistory.sort((a, b) => a.dailyNumber - b.dailyNumber);

  const payload: PlayerStatsResponse = {
    playerId: parsed.data,
    todayDailyNumber: dailyNumber(new Date()),
    dailyHistory,
  };

  return NextResponse.json(payload);
}
