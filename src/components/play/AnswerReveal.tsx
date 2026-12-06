"use client";

import { useEffect } from "react";
import clsx from "clsx";
import { ASSETS } from "@/lib/assets";
import type { TierIndex } from "@/lib/scoring";
import type { RevealData } from "@/store/game";

export interface AnswerRevealProps {
  reveal: RevealData;
  onContinue: () => void;
}

const AUTO_ADVANCE_MS = 2200;

interface TierVisual {
  hex: string;
  label: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
}

const TIER_VISUALS: Record<TierIndex, TierVisual> = {
  0: {
    hex: "#6b8aa8",
    label: "HELLO WORLD",
    textClass: "text-bm-dim",
    borderClass: "border-bm-dim",
    bgClass: "bg-bm-dim/15",
  },
  1: {
    hex: "#d98a4a",
    label: "COPY-PASTED",
    textClass: "text-bm-copper",
    borderClass: "border-bm-copper",
    bgClass: "bg-bm-copper/15",
  },
  2: {
    hex: "#3ddc84",
    label: "TEXTBOOK",
    textClass: "text-bm-green",
    borderClass: "border-bm-green",
    bgClass: "bg-bm-green/15",
  },
  3: {
    hex: "#ffb347",
    label: "DATASHEET",
    textClass: "text-bm-amber",
    borderClass: "border-bm-amber",
    bgClass: "bg-bm-amber/15",
  },
  4: {
    hex: "#ff5c8a",
    label: "ERRATA",
    textClass: "text-bm-pink",
    borderClass: "border-bm-pink",
    bgClass: "bg-bm-pink/15",
  },
  5: {
    hex: "#5ee7ff",
    label: "BARE METAL",
    textClass: "text-bm-cyan",
    borderClass: "border-bm-cyan",
    bgClass: "bg-bm-cyan/15",
  },
};

/**
 * Answer reveal matching answer-reveal.svg:
 * - Dashed tier-colored horizon line with answer bubble & tier tag
 * - Tier badge + optional pick-rate percentage
 * - Tier-specific animation juice + 2.2s auto-advance or tap/Enter continue
 */
export function AnswerReveal({ reveal, onContinue }: AnswerRevealProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onContinue();
    }, AUTO_ADVANCE_MS);

    return () => window.clearTimeout(timer);
  }, [reveal.slot, onContinue]);

  const tierIndex = reveal.tierIndex;
  const visual = tierIndex !== null ? TIER_VISUALS[tierIndex] : null;
  const lineHex = visual?.hex ?? "#ff5c8a";
  const isTimeout = reveal.status === "timeout" || tierIndex === null;

  return (
    <div
      data-testid="answer-reveal"
      onClick={onContinue}
      className={clsx(
        "relative mt-4 w-full max-w-[540px] cursor-pointer select-none",
        tierIndex === 4 && "bm-errata-glitch"
      )}
    >
      {/* Tier 5: full-screen cyan flash */}
      {tierIndex === 5 && (
        <div
          aria-hidden="true"
          className="bm-bare-metal-flash pointer-events-none fixed inset-0 z-40 bg-bm-cyan/35"
        />
      )}

      {/* Tier 3: amber scan line sweep */}
      {tierIndex === 3 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
        >
          <div className="bm-scan-sweep h-16 w-full bg-gradient-to-b from-transparent via-bm-amber/30 to-transparent" />
        </div>
      )}

      {/* Tier 2: textbook page-flip flash */}
      {tierIndex === 2 && (
        <div
          aria-hidden="true"
          className="bm-page-flip pointer-events-none absolute -inset-2 z-0 border border-bm-green/50 bg-bm-green/10"
        />
      )}

      {/* Tier 1: floating Ctrl+C ghost */}
      {tierIndex === 1 && (
        <span
          aria-hidden="true"
          className="bm-ctrl-c-float pointer-events-none absolute -top-4 left-1/2 z-20 -translate-x-1/2 border border-bm-copper bg-bm-panel px-2 py-0.5 font-mono text-xs font-bold text-bm-copper"
        >
          Ctrl+C
        </span>
      )}

      {/* Tier 0: small puff burst */}
      {tierIndex === 0 && (
        <span
          aria-hidden="true"
          className="bm-puff pointer-events-none absolute top-1/2 left-1/2 z-0 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bm-dim/70 bg-bm-dim/10"
        />
      )}

      {/* Dashed reveal horizon line + answer bubble + tier tag */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 py-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-0 left-0 -z-10 -translate-y-1/2 border-t-2 border-dashed opacity-75"
          style={{ borderColor: lineHex }}
        />

        <div
          className={clsx(
            "relative z-10 border-2 bg-bm-panel px-4 py-2 font-mono text-base font-bold shadow-[0_6px_20px_rgba(2,4,8,0.8)] sm:text-lg",
            visual
              ? `${visual.borderClass} ${visual.textClass}`
              : "border-bm-pink text-bm-pink"
          )}
        >
          {isTimeout ? "“TIME OUT” ✕" : `“${reveal.display ?? ""}” ▼`}
        </div>

        <div className="relative z-10 flex items-center gap-2 bg-bm-bg/90 px-2 py-1">
          {tierIndex !== null && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={ASSETS.tags[tierIndex]}
              alt=""
              aria-hidden="true"
              className="h-5 w-auto sm:h-6"
            />
          )}
          <span
            className={clsx(
              "font-mono text-xs font-bold tracking-[0.14em] uppercase",
              visual ? visual.textClass : "text-bm-pink"
            )}
          >
            {visual ? `${visual.label} · ${reveal.points}` : "NO ANSWER · 0"}
          </span>
        </div>
      </div>

      {/* Tier badge + crowd pick rate under the prompt card */}
      <div className="bm-reveal-pop mt-3 flex flex-col items-center gap-2 border border-bm-line/80 bg-bm-panel/90 px-4 py-3 text-center">
        {tierIndex !== null ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ASSETS.tiers[tierIndex]}
            alt={`Tier ${visual?.label ?? ""} (${reveal.points} points)`}
            className="h-12 w-auto sm:h-14"
          />
        ) : (
          <span className="font-pixel text-sm tracking-wider text-bm-pink uppercase">
            0 POINTS · NO DESCENT
          </span>
        )}

        {typeof reveal.pickRatePct === "number" && (
          <p className="font-mono text-xs text-bm-white/90">
            {reveal.pickRatePct}% of players said this
          </p>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onContinue();
          }}
          className="mt-1 cursor-pointer font-mono text-[11px] tracking-[0.18em] text-bm-dim uppercase underline-offset-4 hover:text-bm-cyan hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
        >
          TAP OR PRESS ENTER TO CONTINUE →
        </button>
      </div>
    </div>
  );
}
