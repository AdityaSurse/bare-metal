import { NextResponse } from "next/server";
import type { PacksResponse } from "@/lib/api/types";
import { getAllPacks } from "@/lib/server/packs";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const packs = getAllPacks()
    .filter((pack) => pack.id !== "core")
    .map((pack) => ({
      id: pack.id,
      name: pack.name,
      description: pack.description,
      promptCount: pack.prompts.length,
    }));

  const payload: PacksResponse = { packs };
  return NextResponse.json(payload);
}
