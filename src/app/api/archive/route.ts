import { NextResponse } from "next/server";
import type { ArchiveEntry, ArchiveListResponse } from "@/lib/api/types";
import { dailyNumber } from "@/lib/scoring";
import { dateStringForDailyNumber } from "@/lib/server/packs";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const today = dailyNumber(new Date());
  const archive: ArchiveEntry[] = [];

  for (let day = today - 1; day >= 1; day--) {
    archive.push({
      dailyNumber: day,
      date: dateStringForDailyNumber(day),
    });
  }

  const payload: ArchiveListResponse = {
    todayDailyNumber: today,
    archive,
  };

  return NextResponse.json(payload);
}
