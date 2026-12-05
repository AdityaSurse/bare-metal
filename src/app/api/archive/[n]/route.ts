import { NextResponse } from "next/server";
import { z } from "zod";
import type { ArchiveDayResponse } from "@/lib/api/types";
import { dailyNumber } from "@/lib/scoring";
import { errorResponse } from "@/lib/server/game-service";
import {
  dateStringForDailyNumber,
  getDailyPromptSet,
  toPublicPrompt,
} from "@/lib/server/packs";

export const dynamic = "force-dynamic";

const DayParamSchema = z.coerce.number().int().min(1);

export async function GET(
  _request: Request,
  context: { params: Promise<{ n: string }> }
): Promise<NextResponse> {
  const { n } = await context.params;
  const parsed = DayParamSchema.safeParse(n);
  if (!parsed.success) {
    return errorResponse(400, "Invalid daily number.");
  }

  const today = dailyNumber(new Date());
  const dayNum = parsed.data;

  if (dayNum > today) {
    return errorResponse(404, "Archived teardown not available yet.");
  }

  const prompts = getDailyPromptSet(dayNum).map((prompt, slot) =>
    toPublicPrompt(prompt, slot)
  );

  const payload: ArchiveDayResponse = {
    dailyNumber: dayNum,
    date: dateStringForDailyNumber(dayNum),
    mode: "unlimited",
    prompts,
  };

  return NextResponse.json(payload);
}
