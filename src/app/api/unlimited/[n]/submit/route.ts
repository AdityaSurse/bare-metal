import type { NextResponse } from "next/server";
import { z } from "zod";
import {
  SubmitGuessBodySchema,
  errorResponse,
  handleSubmitGuess,
  parseJsonBody,
} from "@/lib/server/game-service";
import { getDailyPromptSet, getUnlimitedPromptSet } from "@/lib/server/packs";

const SeedSchema = z.coerce.number().int().min(1).max(2_147_483_647);

const UnlimitedSubmitSchema = SubmitGuessBodySchema.extend({
  archive: z.boolean().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ n: string }> }
): Promise<NextResponse> {
  const { n } = await context.params;
  const parsedSeed = SeedSchema.safeParse(n);
  if (!parsedSeed.success) {
    return errorResponse(400, "Seed must be a positive integer.");
  }

  const parsedBody = await parseJsonBody(request, UnlimitedSubmitSchema);
  if (!parsedBody.ok) return parsedBody.response;

  const seed = parsedSeed.data;
  const isArchive = parsedBody.data.archive === true;
  const prompts = isArchive
    ? getDailyPromptSet(seed)
    : getUnlimitedPromptSet(seed);

  return handleSubmitGuess({
    mode: "unlimited",
    runKey: isArchive ? `archive:${seed}` : String(seed),
    prompts,
    body: parsedBody.data,
    requireExistingRun: false,
    allowReplayOnSlot0: true,
  });
}
