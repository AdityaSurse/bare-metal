"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PixelHeading, PixelPanel } from "@/components/ui";
import { getArchive, getPlayerStats } from "@/lib/api/client";
import type { ArchiveEntry } from "@/lib/api/types";
import {
  mergeServerHistory,
  readPlayerProfile,
  type DailyHistoryEntry,
} from "@/lib/player/profile";
import { ZONES, formatDepth } from "@/lib/scoring";

export default function ArchivePage() {
  const [todayNum, setTodayNum] = useState<number>(1);
  const [entries, setEntries] = useState<ArchiveEntry[]>([]);
  const [history, setHistory] = useState<DailyHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const profile = readPlayerProfile();
    setHistory(profile.dailyHistory);

    let active = true;
    Promise.all([
      getArchive(),
      getPlayerStats(profile.playerId).catch(() => null),
    ])
      .then(([archiveRes, statsRes]) => {
        if (!active) return;
        setTodayNum(archiveRes.todayDailyNumber);
        setEntries(archiveRes.archive);

        if (statsRes) {
          const merged = mergeServerHistory(
            profile.playerId,
            statsRes.dailyHistory,
            archiveRes.todayDailyNumber
          );
          setHistory(merged.dailyHistory);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load teardown archive."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const completedByDay = useMemo(() => {
    const map = new Map<number, DailyHistoryEntry>();
    for (const item of history) {
      map.set(item.dailyNumber, item);
    }
    return map;
  }, [history]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 pt-16 pb-12 sm:px-6">
      <PixelPanel
        className="mb-6"
        innerClassName="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
      >
        <div>
          <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
            UNLIMITED RULES · REPLAY PAST DAYS
          </p>
          <PixelHeading as="h1" className="mt-1 text-2xl sm:text-3xl">
            TEARDOWN ARCHIVE
          </PixelHeading>
        </div>

        <Link
          href="/play"
          className="inline-flex min-h-[44px] items-center border-2 border-bm-cyan bg-bm-navy px-4 font-pixel text-xs tracking-wider text-bm-white uppercase transition hover:bg-bm-panel"
        >
          TODAY #{String(todayNum).padStart(3, "0")} →
        </Link>
      </PixelPanel>

      {loading && (
        <PixelPanel>
          <p className="font-mono text-xs text-bm-dim">
            Loading archived teardowns…
          </p>
        </PixelPanel>
      )}

      {error && (
        <PixelPanel>
          <p className="font-mono text-xs text-bm-pink">{error}</p>
        </PixelPanel>
      )}

      {!loading && !error && entries.length === 0 && (
        <PixelPanel>
          <p className="font-mono text-xs text-bm-white">
            Teardown #{String(todayNum).padStart(3, "0")} is live today. Past
            teardowns appear here starting tomorrow.
          </p>
        </PixelPanel>
      )}

      {!loading && !error && entries.length > 0 && (
        <div
          data-testid="archive-grid"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3"
        >
          {entries.map((entry) => {
            const done = completedByDay.get(entry.dailyNumber);
            const zoneInfo = done ? ZONES[done.zone - 1] : null;
            return (
              <Link
                key={entry.dailyNumber}
                href={`/unlimited?archive=${entry.dailyNumber}`}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
              >
                <PixelPanel
                  className="h-full transition group-hover:bg-bm-cyan"
                  innerClassName="flex h-full flex-col justify-between gap-3 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-pixel text-lg text-bm-white group-hover:text-bm-cyan">
                        #{String(entry.dailyNumber).padStart(3, "0")}
                      </span>
                      <p className="mt-0.5 font-mono text-xs text-bm-dim">
                        {entry.date}
                      </p>
                    </div>
                    {done ? (
                      <span className="border border-bm-cyan/60 bg-bm-cyan/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-bm-cyan uppercase">
                        DONE
                      </span>
                    ) : (
                      <span className="border border-bm-line px-2 py-0.5 font-mono text-[10px] tracking-wider text-bm-dim uppercase">
                        OPEN
                      </span>
                    )}
                  </div>

                  {done && zoneInfo ? (
                    <div className="border-t border-bm-line/60 pt-2">
                      <p className="font-pixel text-sm text-bm-cyan">
                        {formatDepth(done.depthNm)}
                      </p>
                      <p className="font-mono text-[10px] tracking-wider text-bm-pink uppercase">
                        {zoneInfo.name}
                      </p>
                    </div>
                  ) : (
                    <p className="border-t border-bm-line/60 pt-2 font-mono text-xs text-bm-dim group-hover:text-bm-white">
                      Play in unlimited mode →
                    </p>
                  )}
                </PixelPanel>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
