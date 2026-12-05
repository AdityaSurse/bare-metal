import { NextResponse } from "next/server";
import type { AnnouncementResponse } from "@/lib/api/types";
import { getPrisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const db = getPrisma();
  const now = new Date();

  const current = await db.announcement.findFirst({
    where: {
      startsAt: { lte: now },
      endsAt: { gte: now },
    },
    orderBy: { startsAt: "desc" },
  });

  const payload: AnnouncementResponse = {
    announcement: current
      ? {
          id: current.id,
          message: current.message,
          startsAt: current.startsAt.toISOString(),
          endsAt: current.endsAt.toISOString(),
        }
      : null,
  };

  return NextResponse.json(payload);
}
