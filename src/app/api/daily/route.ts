import { NextResponse } from "next/server";
import type { DailyResponse } from "@/lib/api/types";
import { dailyNumber } from "@/lib/scoring";
import { getDailyPromptSet, toPublicPrompt } from "@/lib/server/packs";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const today = dailyNumber(new Date());
  const prompts = getDailyPromptSet(today).map((prompt, slot) =>
    toPublicPrompt(prompt, slot)
  );

  const payload: DailyResponse = {
    dailyNumber: today,
    prompts,
  };

  return NextResponse.json(payload);
}
