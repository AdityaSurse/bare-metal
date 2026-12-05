import type { NextResponse } from "next/server";
import { dailyNumber } from "@/lib/scoring";
import {
  SubmitGuessBodySchema,
  handleSubmitGuess,
  parseJsonBody,
} from "@/lib/server/game-service";
import { getDailyPromptSet } from "@/lib/server/packs";

export async function POST(request: Request): Promise<NextResponse> {
  const parsed = await parseJsonBody(request, SubmitGuessBodySchema);
  if (!parsed.ok) return parsed.response;

  const today = dailyNumber(new Date());
  const prompts = getDailyPromptSet(today);

  return handleSubmitGuess({
    mode: "daily",
    runKey: String(today),
    prompts,
    body: parsed.data,
    requireExistingRun: true,
    allowReplayOnSlot0: false,
  });
}
