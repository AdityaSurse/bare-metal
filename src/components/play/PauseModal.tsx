"use client";

import Link from "next/link";
import { PixelButton, PixelHeading, PixelPanel } from "@/components/ui";
import type { GameMode } from "@/store/game";

export interface PauseModalProps {
  open: boolean;
  mode: GameMode;
  onResume: () => void;
  onRestartUnlimited?: () => void;
}

/**
 * Pause / options modal triggered by Esc.
 * Pauses the timer ONLY in unlimited mode; daily mode clearly warns that the clock keeps running.
 */
export function PauseModal({
  open,
  mode,
  onResume,
  onRestartUnlimited,
}: PauseModalProps) {
  if (!open) {
    return null;
  }

  const isDaily = mode === "daily";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-bm-bg/80 px-4 backdrop-blur-[2px]"
    >
      <PixelPanel className="w-full max-w-md">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <PixelHeading id="pause-modal-title" as="h2" className="text-lg">
              {isDaily ? "TEARDOWN PAUSED?" : "PAUSED"}
            </PixelHeading>
            <span className="border border-bm-line bg-bm-navy px-2 py-0.5 font-mono text-[10px] tracking-[0.2em] text-bm-dim uppercase">
              {mode}
            </span>
          </div>

          <div
            className={
              isDaily
                ? "border border-bm-pink/70 bg-bm-pink/10 px-3 py-2.5 font-mono text-xs text-bm-pink"
                : "border border-bm-cyan/70 bg-bm-cyan/10 px-3 py-2.5 font-mono text-xs text-bm-cyan"
            }
          >
            {isDaily
              ? "Daily mode clock cannot be paused — the 25s timer keeps running while this overlay is open."
              : "Unlimited mode timer is paused until you resume."}
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <PixelButton variant="primary" onClick={onResume} autoFocus>
              RESUME RUN (ESC)
            </PixelButton>

            {!isDaily && onRestartUnlimited && (
              <PixelButton variant="ghost" onClick={onRestartUnlimited}>
                NEW UNLIMITED SEED
              </PixelButton>
            )}

            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center border border-bm-line px-4 py-2 font-mono text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan/60 hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
            >
              RETURN TO SURFACE
            </Link>
          </div>
        </div>
      </PixelPanel>
    </div>
  );
}
