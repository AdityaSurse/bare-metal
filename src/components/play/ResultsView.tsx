"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { PixelButton, PixelHeading, PixelPanel } from "@/components/ui";
import type { RunSummary } from "@/lib/api/types";
import type { TierIndex } from "@/lib/scoring";
import type { GameMode } from "@/store/game";

export interface ResultsViewProps {
  summary: RunSummary;
  mode: GameMode;
  alreadyPlayed?: boolean;
  onPlayUnlimited: () => void;
}

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function msUntilMidnightIst(nowMs: number = Date.now()): number {
  const istNow = nowMs + IST_OFFSET_MS;
  const nextMidnightIst = (Math.floor(istNow / DAY_MS) + 1) * DAY_MS;
  return Math.max(0, nextMidnightIst - istNow);
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

const TIER_TEXT_CLASS: Record<TierIndex, string> = {
  0: "text-bm-dim border-bm-dim/60",
  1: "text-bm-copper border-bm-copper/60",
  2: "text-bm-green border-bm-green/60",
  3: "text-bm-amber border-bm-amber/60",
  4: "text-bm-pink border-bm-pink/60",
  5: "text-bm-cyan border-bm-cyan/60",
};

const TIER_EMOJI: Record<TierIndex, string> = {
  0: "⬜",
  1: "🟫",
  2: "🟩",
  3: "🟨",
  4: "🟥",
  5: "🟦",
};

function buildShareText(summary: RunSummary, mode: GameMode): string {
  const header =
    mode === "daily" && summary.dailyNumber !== undefined
      ? `BARE METAL · TEARDOWN #${String(summary.dailyNumber).padStart(3, "0")}`
      : `BARE METAL · UNLIMITED #${summary.seed ?? 0}`;

  const tiles = summary.guesses
    .map((g) => (g.tierIndex !== null ? TIER_EMOJI[g.tierIndex] : "⬛"))
    .join(" ");

  const scores = summary.guesses.map((g) => g.points).join(" · ");

  return [
    header,
    `DEPTH: ${summary.depthFormatted} (${summary.zone.name.toUpperCase()})`,
    `SCORE: ${summary.score}/700`,
    tiles,
    scores,
    "rarer answers sink deeper",
  ].join("\n");
}

/**
 * Post-run summary view with 7-slot breakdown, clipboard share, and midnight IST countdown.
 */
export function ResultsView({
  summary,
  mode,
  alreadyPlayed = false,
  onPlayUnlimited,
}: ResultsViewProps) {
  const [copied, setCopied] = useState(false);
  const [countdownMs, setCountdownMs] = useState<number>(() =>
    msUntilMidnightIst()
  );

  useEffect(() => {
    if (mode !== "daily") return;
    setCountdownMs(msUntilMidnightIst());
    const id = window.setInterval(() => {
      setCountdownMs(msUntilMidnightIst());
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  const handleCopyShare = async () => {
    const text = buildShareText(summary, mode);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS/sandbox contexts; ignore cleanly.
    }
  };

  const title = alreadyPlayed
    ? "ALREADY PLAYED TODAY"
    : mode === "daily"
      ? "TEARDOWN COMPLETE"
      : "DESCENT COMPLETE";

  const runLabel =
    mode === "daily" && summary.dailyNumber !== undefined
      ? `TEARDOWN #${String(summary.dailyNumber).padStart(3, "0")}`
      : `SEED ${summary.seed ?? 0}`;

  return (
    <section
      data-testid="results-view"
      aria-label="Run results"
      className="relative z-30 mx-auto my-4 w-full max-w-2xl px-3 pb-10 sm:px-6"
    >
      <PixelPanel className="w-full" innerClassName="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-bm-line pb-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
              {runLabel}
            </p>
            <PixelHeading as="h1" className="mt-1 text-xl sm:text-2xl">
              {title}
            </PixelHeading>
          </div>
          <div className="border border-bm-line bg-bm-navy/80 px-3 py-1.5 text-right">
            <span className="block font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
              ZONE {String(summary.zone.zone).padStart(2, "0")}
            </span>
            <span className="font-mono text-xs font-bold text-bm-white uppercase">
              {summary.zone.name}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="border border-bm-line bg-bm-navy/70 p-3">
            <span className="block font-mono text-[10px] tracking-[0.22em] text-bm-dim uppercase">
              DEPTH REACHED
            </span>
            <span className="mt-1 block font-pixel text-lg text-bm-cyan sm:text-xl">
              {summary.depthFormatted}
            </span>
          </div>
          <div className="border border-bm-line bg-bm-navy/70 p-3">
            <span className="block font-mono text-[10px] tracking-[0.22em] text-bm-dim uppercase">
              TOTAL SCORE
            </span>
            <span className="mt-1 block font-pixel text-lg text-bm-pink sm:text-xl">
              {summary.score} / 700
            </span>
          </div>
          <div className="col-span-2 border border-bm-line bg-bm-navy/70 p-3 sm:col-span-1">
            <span className="block font-mono text-[10px] tracking-[0.22em] text-bm-dim uppercase">
              DEEPEST PICK
            </span>
            <span className="mt-1 block truncate font-mono text-sm font-bold text-bm-white">
              {summary.bestAnswer
                ? `${summary.bestAnswer.display} (+${summary.bestAnswer.points})`
                : "NONE"}
            </span>
          </div>
        </div>

        {mode === "daily" && (
          <div
            data-testid="ist-countdown"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-bm-cyan/40 bg-bm-navy/80 px-3.5 py-2.5"
          >
            <span className="font-mono text-xs text-bm-white">
              come back tomorrow for the next teardown
            </span>
            <span className="font-mono text-xs font-bold tracking-wider text-bm-cyan tabular-nums">
              NEXT IN {formatCountdown(countdownMs)} IST
            </span>
          </div>
        )}

        <div className="mt-5">
          <h2 className="mb-2 font-mono text-[11px] tracking-[0.24em] text-bm-dim uppercase">
            7-SLOT TEARDOWN LOG
          </h2>
          <div className="divide-y divide-bm-line/60 border border-bm-line bg-bm-bg/60">
            {summary.guesses.map((item) => {
              const tierClass =
                item.tierIndex !== null
                  ? TIER_TEXT_CLASS[item.tierIndex]
                  : "text-bm-pink border-bm-pink/50";
              return (
                <div
                  key={item.slot}
                  className="grid grid-cols-[1fr_auto] items-center gap-2 px-3 py-2.5 sm:grid-cols-[1.4fr_1fr_auto]"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] tracking-wider text-bm-dim uppercase">
                      #{item.slot + 1}
                    </span>
                    <p className="truncate font-mono text-xs text-bm-white/90">
                      {item.promptText}
                    </p>
                  </div>

                  <div className="col-span-2 flex items-center justify-between gap-2 sm:col-span-1 sm:justify-end">
                    <span className="truncate font-mono text-xs font-bold text-bm-white">
                      {item.display ?? (item.timedOut ? "TIME OUT" : "—")}
                    </span>
                    <span
                      className={clsx(
                        "shrink-0 border px-1.5 py-0.5 font-mono text-[10px] tracking-wider uppercase",
                        tierClass
                      )}
                    >
                      {item.tierName ?? "MISSED"}
                    </span>
                  </div>

                  <div className="col-start-2 row-start-1 text-right font-pixel text-sm text-bm-cyan sm:col-start-3 sm:row-start-auto">
                    +{item.points}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <PixelButton
            variant="danger"
            onClick={handleCopyShare}
            className="flex-1"
          >
            {copied ? "COPIED RESULT!" : "SHARE RESULT"}
          </PixelButton>
          <PixelButton
            variant="primary"
            onClick={onPlayUnlimited}
            className="flex-1"
          >
            PLAY UNLIMITED
          </PixelButton>
          <Link
            href="/archive"
            className="inline-flex min-h-[44px] items-center justify-center border border-bm-line px-4 py-2 font-mono text-xs tracking-wider text-bm-white uppercase transition hover:border-bm-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
          >
            ARCHIVE
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center border border-bm-line px-4 py-2 font-mono text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
          >
            SURFACE
          </Link>
        </div>
      </PixelPanel>
    </section>
  );
}
