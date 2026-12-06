import { NextResponse } from "next/server";
import { z } from "zod";
import type { UnlimitedResponse } from "@/lib/api/types";
import { errorResponse } from "@/lib/server/game-service";
import {
  getPackById,
  getUnlimitedPromptSet,
  toPublicPrompt,
} from "@/lib/server/packs";

export const dynamic = "force-dynamic";

const SeedSchema = z.coerce.number().int().min(1).max(2_147_483_647);

export async function GET(
  request: Request,
  context: { params: Promise<{ n: string }> }
): Promise<NextResponse> {
  const { n } = await context.params;
  const parsed = SeedSchema.safeParse(n);
  if (!parsed.success) {
    return errorResponse(400, "Seed must be a positive integer.");
  }

  const url = new URL(request.url);
  const packId = url.searchParams.get("pack")?.trim() || undefined;
  if (packId && !getPackById(packId)) {
    return errorResponse(404, "Themed pack not found.");
  }

  const seed = parsed.data;
  const prompts = getUnlimitedPromptSet(seed, packId).map((prompt, slot) =>
    toPublicPrompt(prompt, slot)
  );

  const payload: UnlimitedResponse = {
    seed,
    prompts,
  };

  return NextResponse.json(payload);
}
