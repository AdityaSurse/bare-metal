"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { PixelButton, PixelPanel } from "@/components/ui";
import { getReveal } from "@/lib/api/client";
import type { RevealPromptItem, RunSummary } from "@/lib/api/types";
import { verdictForZone, type TierIndex } from "@/lib/scoring";
import { buildOgImagePath, buildShareText } from "@/lib/share/share";
import type { GameMode } from "@/store/game";

export interface ResultsViewProps {
  summary: RunSummary;
  mode: GameMode;
  playerId?: string | null;
  packId?: string | null;
  archiveDay?: number | null;
  alreadyPlayed?: boolean;
  onPlayUnlimited: () => void;
  onNextTeardown?: () => void;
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

const TIER_BAR_HEX: Record<TierIndex, string> = {
  0: "#6b8aa8",
  1: "#d98a4a",
  2: "#3ddc84",
  3: "#ffb347",
  4: "#ff5c8a",
  5: "#5ee7ff",
};

/**
 * Post-run summary screen:
 * - Slides up over final depth with TEARDOWN #NNN, big cyan depth, pink zone name, score / 700, verdict
 * - 7 answer rows with tier colors and "★ deepest cut" marker
 * - Collapsible "What everyone else said" top-5 bars from /api/daily/[n]/reveal
 * - Exact spoiler-free SHARE + "copied. bzzt!" toast + Download PNG card + midnight IST countdown
 */
export function ResultsView({
  summary,
  mode,
  playerId,
  packId,
  archiveDay,
  alreadyPlayed = false,
  onPlayUnlimited,
  onNextTeardown,
}: ResultsViewProps) {
  const [toast, setToast] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [countdownMs, setCountdownMs] = useState<number>(() =>
    msUntilMidnightIst()
  );
  const [revealBySlot, setRevealBySlot] = useState<
    Record<number, RevealPromptItem>
  >({});
  const [openSlots, setOpenSlots] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (mode !== "daily") return;
    setCountdownMs(msUntilMidnightIst());
    const id = window.setInterval(() => {
      setCountdownMs(msUntilMidnightIst());
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  useEffect(() => {
    if (mode !== "daily" || summary.dailyNumber === undefined || !playerId) {
      return;
    }

    let active = true;
    getReveal(summary.dailyNumber, playerId)
      .then((res) => {
        if (!active) return;
        const map: Record<number, RevealPromptItem> = {};
        for (const item of res.prompts) {
          map[item.slot] = item;
        }
        setRevealBySlot(map);
      })
      .catch(() => {
        // Optional crowd breakdown; fail silently if not finished or offline.
      });

    return () => {
      active = false;
    };
  }, [mode, summary.dailyNumber, playerId]);

  const deepestSlot = useMemo(() => {
    if (summary.bestAnswer) {
      return summary.bestAnswer.slot;
    }
    let best: { slot: number; points: number } | null = null;
    for (const g of summary.guesses) {
      if (g.points > 0 && (!best || g.points > best.points)) {
        best = { slot: g.slot, points: g.points };
      }
    }
    return best?.slot ?? null;
  }, [summary.bestAnswer, summary.guesses]);

  const ogPath = useMemo(() => {
    const n =
      mode === "daily"
        ? (summary.dailyNumber ?? 1)
        : (archiveDay ?? summary.seed ?? 1);
    const tiers = Array.from({ length: 7 }, (_, idx) => {
      const g = summary.guesses.find((item) => item.slot === idx);
      return g ? g.tierIndex : null;
    });
    const base = buildOgImagePath({
      n,
      depthNm: summary.depthNm,
      tiers,
    });
    return mode === "unlimited" ? `${base}&m=u` : base;
  }, [mode, summary, archiveDay]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleShare = async () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const text = buildShareText(summary, origin, mode);

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: "Bare Metal",
          text,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        // Fall through to clipboard copy.
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      showToast("copied. bzzt!");
    } catch {
      showToast("copy unavailable");
    }
  };

  const handleDownloadCard = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const res = await fetch(ogPath);
      if (!res.ok) throw new Error("Failed to render card");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const numLabel =
        mode === "daily"
          ? String(summary.dailyNumber ?? 1).padStart(3, "0")
          : `endless-${summary.seed ?? 1}`;
      anchor.href = url;
      anchor.download = `bare-metal-${numLabel}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast("card download failed");
    } finally {
      setDownloading(false);
    }
  };

  const toggleSlot = (slot: number) => {
    setOpenSlots((prev) => ({ ...prev, [slot]: !prev[slot] }));
  };

  const headerKicker =
    mode === "daily"
      ? `TEARDOWN #${String(summary.dailyNumber ?? 1).padStart(3, "0")}`
      : archiveDay
        ? `ARCHIVE TEARDOWN #${String(archiveDay).padStart(3, "0")}`
        : packId
          ? `PACK · ${packId.toUpperCase()} · #${summary.seed ?? 1}`
          : `ENDLESS TEARDOWN #${summary.seed ?? 1}`;

  const verdict = verdictForZone(summary.zone.zone);

  return (
    <section
      data-testid="results-view"
      aria-label="Run results"
      className="relative z-30 mx-auto my-4 w-full max-w-2xl px-3 pb-10 sm:px-6"
    >
      <PixelPanel
        className="bm-panel-slide-up w-full"
        innerClassName="p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-bm-line pb-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.25em] text-bm-dim uppercase">
              {alreadyPlayed
                ? `${headerKicker} · ALREADY PLAYED`
                : headerKicker}
            </p>
            <div
              data-testid="results-depth"
              className="mt-1 font-pixel text-3xl text-bm-cyan sm:text-4xl"
            >
              {summary.depthFormatted}
            </div>
            <p className="mt-1 font-mono text-xs font-bold tracking-[0.22em] text-bm-pink uppercase sm:text-sm">
              {summary.zone.name.toUpperCase()} ZONE
            </p>
          </div>

          <div className="border border-bm-line bg-bm-navy/85 px-3.5 py-2 text-right">
            <span className="block font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
              TOTAL SCORE
            </span>
            <span
              data-testid="results-score"
              className="mt-0.5 block font-pixel text-xl text-bm-white sm:text-2xl"
            >
              {summary.score} / 700
            </span>
          </div>
        </div>

        {/* Zone verdict */}
        <p
          data-testid="zone-verdict"
          className="mt-3 border-l-2 border-bm-cyan bg-bm-navy/60 px-3 py-2 font-mono text-xs text-bm-white/95 sm:text-sm"
        >
          {verdict}
        </p>

        {/* Next daily countdown */}
        {mode === "daily" && (
          <div
            data-testid="ist-countdown"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-bm-cyan/40 bg-bm-navy/80 px-3.5 py-2.5"
          >
            <span className="font-mono text-xs text-bm-white">
              next teardown
            </span>
            <span className="font-mono text-xs font-bold tracking-wider text-bm-cyan tabular-nums">
              {formatCountdown(countdownMs)} IST
            </span>
          </div>
        )}

        {/* 7 answer rows */}
        <div className="mt-4">
          <h2 className="mb-2 font-mono text-[11px] tracking-[0.24em] text-bm-dim uppercase">
            7-SLOT TEARDOWN LOG
          </h2>
          <div className="divide-y divide-bm-line/60 border border-bm-line bg-bm-bg/65">
            {summary.guesses.map((item) => {
              const tierClass =
                item.tierIndex !== null
                  ? TIER_TEXT_CLASS[item.tierIndex]
                  : "text-bm-pink border-bm-pink/50";
              const isDeepestCut = deepestSlot === item.slot && item.points > 0;
              const revealPrompt = revealBySlot[item.slot];
              const isOpen = Boolean(openSlots[item.slot]);

              return (
                <div key={item.slot} className="px-3 py-2.5">
                  <div className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[1.35fr_1fr_auto]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] tracking-wider text-bm-dim uppercase">
                          #{item.slot + 1}
                        </span>
                        {isDeepestCut && (
                          <span className="border border-bm-cyan/70 bg-bm-cyan/15 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-bm-cyan uppercase">
                            ★ deepest cut
                          </span>
                        )}
                      </div>
                      <p className="truncate font-mono text-xs text-bm-dim">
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
                        {item.tierName ?? "TIMEOUT"}
                      </span>
                    </div>

                    <div className="col-start-2 row-start-1 text-right font-pixel text-sm text-bm-cyan sm:col-start-3 sm:row-start-auto">
                      +{item.points}
                    </div>
                  </div>

                  {/* Collapsible "What everyone else said" for finished daily runs */}
                  {mode === "daily" && revealPrompt && (
                    <div className="mt-2">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleSlot(item.slot)}
                        className="cursor-pointer font-mono text-[11px] tracking-wider text-bm-dim uppercase transition hover:text-bm-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
                      >
                        {isOpen ? "▾" : "▸"} What everyone else said (
                        {revealPrompt.totalPicks})
                      </button>

                      {isOpen && (
                        <div className="mt-2 space-y-1.5 border-l border-bm-line pl-3">
                          {revealPrompt.topAnswers.length === 0 ? (
                            <p className="font-mono text-[11px] text-bm-dim">
                              No crowd picks recorded yet.
                            </p>
                          ) : (
                            revealPrompt.topAnswers.map((ans) => {
                              const barColor =
                                TIER_BAR_HEX[ans.tierIndex] ?? "#6b8aa8";
                              return (
                                <div
                                  key={ans.answerId}
                                  className="grid grid-cols-[minmax(80px,1fr)_96px_46px] items-center gap-2 font-mono text-[11px]"
                                >
                                  <span className="truncate text-bm-white/90">
                                    {ans.display}
                                  </span>
                                  <div className="h-2 w-full bg-bm-navy">
                                    <div
                                      className="h-full"
                                      style={{
                                        width: `${Math.min(100, Math.max(4, ans.pickPct))}%`,
                                        backgroundColor: barColor,
                                      }}
                                    />
                                  </div>
                                  <span className="text-right text-bm-dim tabular-nums">
                                    {ans.pickPct}%
                                  </span>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Toast banner */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 border border-bm-cyan bg-bm-cyan/15 px-3 py-1.5 text-center font-mono text-xs text-bm-cyan"
          >
            {toast}
          </div>
        )}

        {/* Share + Download + Mode Actions */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <PixelButton
            variant="danger"
            data-testid="share-button"
            onClick={() => void handleShare()}
            className="flex-1"
          >
            SHARE
          </PixelButton>
          <PixelButton
            variant="ghost"
            onClick={() => void handleDownloadCard()}
            disabled={downloading}
            className="flex-1"
          >
            {downloading ? "RENDERING…" : "DOWNLOAD CARD"}
          </PixelButton>

          {mode === "unlimited" && onNextTeardown ? (
            <PixelButton
              variant="primary"
              data-testid="next-teardown-button"
              onClick={onNextTeardown}
              className="flex-1"
            >
              NEXT TEARDOWN →
            </PixelButton>
          ) : (
            <PixelButton
              variant="primary"
              onClick={onPlayUnlimited}
              className="flex-1"
            >
              PLAY UNLIMITED
            </PixelButton>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-bm-line/60 pt-3">
          <div className="flex flex-wrap gap-2">
            <Link
              href="/me"
              className="inline-flex min-h-[40px] items-center border border-bm-line px-3 font-mono text-xs tracking-wider text-bm-cyan uppercase transition hover:border-bm-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
            >
              MY TEARDOWNS
            </Link>
            <Link
              href="/archive"
              className="inline-flex min-h-[40px] items-center border border-bm-line px-3 font-mono text-xs tracking-wider text-bm-white uppercase transition hover:border-bm-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
            >
              ARCHIVE
            </Link>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center border border-bm-line px-3 font-mono text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
          >
            SURFACE
          </Link>
        </div>
      </PixelPanel>
    </section>
  );
}
