"use client";

import clsx from "clsx";

export interface PromptCardProps {
  /** Zero-based slot index (0..6). */
  slot: number;
  text: string;
  category?: string;
  className?: string;
}

/**
 * Centre prompt card matching prompt-card.svg.
 * Slides down from the HUD whenever slot changes.
 */
export function PromptCard({
  slot,
  text,
  category,
  className,
}: PromptCardProps) {
  return (
    <section
      key={slot}
      aria-label={`Prompt ${slot + 1} of 7`}
      className={clsx(
        "bm-card-slide-down w-full max-w-[540px] border-2 border-bm-line bg-bm-panel/95 px-5 py-5 shadow-[0_12px_36px_rgba(2,4,8,0.65)] sm:px-7 sm:py-6",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
          PROMPT {slot + 1} OF 7
        </p>
        {category && (
          <span className="border border-bm-line/80 bg-bm-navy/70 px-2 py-0.5 font-mono text-[10px] tracking-[0.18em] text-bm-dim uppercase">
            {category}
          </span>
        )}
      </div>

      <h2
        data-testid="prompt-text"
        className="mt-3 font-pixel text-lg leading-snug tracking-wide text-bm-white uppercase sm:text-2xl"
      >
        {text}
      </h2>

      <p className="mt-4 font-mono text-xs tracking-[0.08em] text-bm-dim">
        ▼ rarer answers sink deeper ▼
      </p>
    </section>
  );
}
