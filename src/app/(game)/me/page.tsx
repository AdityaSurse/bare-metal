"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PixelHeading, PixelPanel } from "@/components/ui";
import { getPlayerStats } from "@/lib/api/client";
import {
  mergeServerHistory,
  readPlayerProfile,
  type DailyHistoryEntry,
  type PlayerProfile,
} from "@/lib/player/profile";
import { ZONES, dailyNumber, formatDepth } from "@/lib/scoring";

const ZONE_BAR_COLORS: readonly string[] = [
  "#9fd3ff", // Zone 1
  "#4a7fb8", // Zone 2
  "#3ddc84", // Zone 3
  "#8aa0b8", // Zone 4
  "#d98a4a", // Zone 5
  "#ffb347", // Zone 6
  "#ff5c8a", // Zone 7
  "#9b7bff", // Zone 8
  "#5ee7ff", // Zone 9
];

export default function MyTeardownsPage() {
  const [todayNum, setTodayNum] = useState<number>(() =>
    dailyNumber(new Date())
  );
  const [profile, setProfile] = useState<PlayerProfile | null>(null);

  useEffect(() => {
    const initialToday = dailyNumber(new Date());
    setTodayNum(initialToday);
    const local = readPlayerProfile(initialToday);
    setProfile(local);

    let active = true;
    getPlayerStats(local.playerId)
      .then((res) => {
        if (!active) return;
        setTodayNum(res.todayDailyNumber);
        const merged = mergeServerHistory(
          local.playerId,
          res.dailyHistory,
          res.todayDailyNumber
        );
        setProfile(merged);
      })
      .catch(() => {
        // Offline fallback keeps bm:player:v1 stats visible.
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = profile?.stats;

  const historyMap = useMemo(() => {
    const map = new Map<number, DailyHistoryEntry>();
    for (const item of profile?.dailyHistory ?? []) {
      map.set(item.dailyNumber, item);
    }
    return map;
  }, [profile]);

  const maxZoneCount = useMemo(() => {
    if (!stats) return 1;
    return Math.max(1, ...stats.zoneHistogram);
  }, [stats]);

  const calendarDays = useMemo(() => {
    const start = todayNum - 29;
    return Array.from({ length: 30 }, (_, idx) => {
      const dayNum = start + idx;
      const entry = dayNum >= 1 ? historyMap.get(dayNum) : undefined;
      return {
        dayNum,
        inLaunchRange: dayNum >= 1,
        entry,
      };
    });
  }, [todayNum, historyMap]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-5 px-4 pt-16 pb-12 sm:px-6">
      <PixelPanel innerClassName="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
            PLAYER PROFILE · SYNCED BY ID
          </p>
          <PixelHeading as="h1" className="mt-1 text-2xl sm:text-3xl">
            MY TEARDOWNS
          </PixelHeading>
        </div>

        <Link
          href="/play"
          className="inline-flex min-h-[44px] items-center border-2 border-bm-cyan bg-bm-navy px-4 font-pixel text-xs tracking-wider text-bm-white uppercase transition hover:bg-bm-panel"
        >
          PLAY TODAY →
        </Link>
      </PixelPanel>

      {/* Headline streak & depth stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <PixelPanel innerClassName="p-3.5 text-center">
          <span className="block font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
            CURRENT STREAK
          </span>
          <span
            data-testid="stat-current-streak"
            className="mt-1 block font-pixel text-2xl text-bm-cyan"
          >
            {stats?.currentStreak ?? 0}
          </span>
        </PixelPanel>

        <PixelPanel innerClassName="p-3.5 text-center">
          <span className="block font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
            BEST STREAK
          </span>
          <span
            data-testid="stat-best-streak"
            className="mt-1 block font-pixel text-2xl text-bm-pink"
          >
            {stats?.bestStreak ?? 0}
          </span>
        </PixelPanel>

        <PixelPanel innerClassName="p-3.5 text-center">
          <span className="block font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
            PLAYED
          </span>
          <span
            data-testid="stat-played"
            className="mt-1 block font-pixel text-2xl text-bm-white"
          >
            {stats?.teardownsPlayed ?? 0}
          </span>
        </PixelPanel>

        <PixelPanel innerClassName="p-3.5 text-center">
          <span className="block font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
            AVG DEPTH
          </span>
          <span
            data-testid="stat-avg-depth"
            className="mt-1 block font-pixel text-lg text-bm-amber sm:text-xl"
          >
            {stats?.averageDepthFormatted ?? "—"}
          </span>
        </PixelPanel>

        <PixelPanel
          className="col-span-2 sm:col-span-1"
          innerClassName="p-3.5 text-center"
        >
          <span className="block font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
            DEEPEST EVER
          </span>
          <span
            data-testid="stat-deepest"
            className="mt-1 block font-pixel text-lg text-bm-green sm:text-xl"
          >
            {stats?.deepestFormatted ?? "—"}
          </span>
        </PixelPanel>
      </div>

      {/* 9-Zone Histogram */}
      <PixelPanel innerClassName="p-5">
        <h2 className="mb-3 font-mono text-[11px] tracking-[0.25em] text-bm-dim uppercase">
          FINAL ZONE DISTRIBUTION
        </h2>
        <div data-testid="zone-histogram" className="space-y-2">
          {ZONES.map((zone, idx) => {
            const count = stats?.zoneHistogram[idx] ?? 0;
            const widthPct =
              count > 0 ? Math.max(4, (count / maxZoneCount) * 100) : 0;
            const barColor = ZONE_BAR_COLORS[idx] ?? "#5ee7ff";
            return (
              <div
                key={zone.zone}
                className="grid grid-cols-[135px_1fr_36px] items-center gap-3 font-mono text-xs sm:grid-cols-[180px_1fr_42px]"
              >
                <span className="truncate text-bm-white/90">
                  {String(zone.zone).padStart(2, "0")} {zone.name}
                </span>
                <div className="h-3.5 w-full border border-bm-line/60 bg-bm-bg">
                  {widthPct > 0 && (
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  )}
                </div>
                <span className="text-right text-bm-dim tabular-nums">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </PixelPanel>

      {/* Last 30 days calendar strip */}
      <PixelPanel innerClassName="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-[11px] tracking-[0.25em] text-bm-dim uppercase">
            LAST 30 DAYS BY FINAL ZONE
          </h2>
          <span className="font-mono text-[10px] text-bm-dim">
            COLOURED CELLS = COMPLETED DAILY TEARDOWN
          </span>
        </div>

        <div
          data-testid="calendar-strip"
          role="list"
          aria-label="Last 30 days by final zone"
          className="grid grid-cols-6 gap-2 sm:grid-cols-10 md:grid-cols-15"
        >
          {calendarDays.map((cell, idx) => {
            const fill = cell.entry
              ? ZONE_BAR_COLORS[cell.entry.zone - 1]
              : undefined;
            const label = !cell.inLaunchRange
              ? "Pre-launch"
              : cell.entry
                ? `Teardown #${cell.dayNum}: ${formatDepth(cell.entry.depthNm)} (${ZONES[cell.entry.zone - 1]?.name ?? ""})`
                : `Teardown #${cell.dayNum}: Not played`;

            return (
              <div
                key={idx}
                role="listitem"
                title={label}
                aria-label={label}
                className="flex aspect-square flex-col items-center justify-center border border-bm-line font-mono text-[10px]"
                style={{
                  backgroundColor:
                    fill ?? (cell.inLaunchRange ? "#0b1628" : "#050a14"),
                  color: fill ? "#050a14" : "#8aa8c7",
                }}
              >
                <span className="font-bold">
                  {cell.inLaunchRange ? cell.dayNum : ""}
                </span>
              </div>
            );
          })}
        </div>
      </PixelPanel>
    </main>
  );
}
