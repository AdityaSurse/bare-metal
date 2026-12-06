"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { PixelPanel } from "@/components/ui";
import { formatDepth } from "@/lib/scoring";

export interface PlayHudProps {
  depthNm: number;
  score: number;
  /** Current zero-based slot (0..6). */
  slot: number;
  /** Number of slots completed so far (0..7). */
  completedCount: number;
  /** Trigger chromatic aberration on HUD for 800 ms (BARE METAL tier). */
  aberrate?: boolean;
  /** Optional pause trigger for mouse/touch users (matches Esc key). */
  onPause?: () => void;
  showPauseButton?: boolean;
}

const SCORE_ANIMATION_MS = 600;

/**
 * Top HUD matching hud-top.svg: DEPTH chamfered panel, 7 progress squares + PROMPT N OF 7,
 * and SCORE chamfered panel with a 600ms rAF count-up animation.
 */
export function PlayHud({
  depthNm,
  score,
  slot,
  completedCount,
  aberrate = false,
  onPause,
  showPauseButton = false,
}: PlayHudProps) {
  const [displayScore, setDisplayScore] = useState(score);
  const previousScoreRef = useRef(score);

  useEffect(() => {
    const startScore = previousScoreRef.current;
    if (startScore === score) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      previousScoreRef.current = score;
      setDisplayScore(score);
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / SCORE_ANIMATION_MS, 1);
      // Ease out cubic so the counter slows down crisply on landing.
      const eased = 1 - (1 - t) ** 3;
      const nextValue = Math.round(startScore + (score - startScore) * eased);
      setDisplayScore(nextValue);

      if (t < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        previousScoreRef.current = score;
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
      previousScoreRef.current = score;
    };
  }, [score]);

  const clampedSlot = Math.min(Math.max(slot, 0), 6);
  const formattedDepth = formatDepth(depthNm);

  return (
    <header
      className={clsx(
        "relative z-30 mx-auto w-full max-w-4xl px-3 pt-16 sm:px-16 sm:pt-4",
        aberrate && "bm-hud-aberration"
      )}
    >
      <div className="grid grid-cols-[minmax(96px,1fr)_auto_minmax(96px,1fr)] items-center gap-2 sm:grid-cols-[164px_1fr_164px] sm:gap-4">
        <PixelPanel
          innerClassName="flex flex-col items-center justify-center px-2 py-2 sm:px-3 sm:py-2.5"
          aria-label={`Depth ${formattedDepth}`}
        >
          <span className="font-mono text-[10px] tracking-[0.25em] text-bm-dim uppercase">
            DEPTH
          </span>
          <span
            data-testid="hud-depth"
            className="mt-0.5 font-pixel text-base whitespace-nowrap text-bm-cyan sm:text-xl"
          >
            {formattedDepth}
          </span>
        </PixelPanel>

        <div className="flex flex-col items-center justify-center gap-1.5">
          <div
            className="flex items-center gap-1.5 sm:gap-2"
            role="list"
            aria-label={`Progress: ${completedCount} of 7 prompts completed`}
          >
            {Array.from({ length: 7 }, (_, index) => {
              const isDone = index < completedCount;
              const isCurrent = index === clampedSlot && completedCount < 7;
              return (
                <span
                  key={index}
                  role="listitem"
                  aria-label={`Prompt ${index + 1} ${isDone ? "completed" : isCurrent ? "active" : "pending"}`}
                  className={clsx(
                    "h-3 w-3 border-2 transition-colors sm:h-3.5 sm:w-3.5",
                    isDone
                      ? "border-bm-dim bg-bm-pink"
                      : isCurrent
                        ? "border-bm-cyan bg-bm-cyan/20"
                        : "border-bm-dim bg-transparent"
                  )}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-[0.22em] text-bm-dim uppercase sm:text-[11px]">
              PROMPT {clampedSlot + 1} OF 7
            </span>
            {showPauseButton && onPause && (
              <button
                type="button"
                onClick={onPause}
                className="cursor-pointer border border-bm-line bg-bm-panel/80 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
                aria-label="Pause or options (Esc)"
              >
                ESC
              </button>
            )}
          </div>
        </div>

        <PixelPanel
          innerClassName="flex flex-col items-center justify-center px-2 py-2 sm:px-3 sm:py-2.5"
          aria-label={`Score ${displayScore}`}
        >
          <span className="font-mono text-[10px] tracking-[0.25em] text-bm-dim uppercase">
            SCORE
          </span>
          <span
            data-testid="hud-score"
            className="mt-0.5 font-pixel text-base text-bm-pink tabular-nums sm:text-xl"
          >
            {displayScore}
          </span>
        </PixelPanel>
      </div>
    </header>
  );
}
