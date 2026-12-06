"use client";

import { useEffect, useRef, type FormEvent } from "react";
import clsx from "clsx";
import { playKeyTick, unlockAudio } from "@/lib/sound";
import { PROMPT_DURATION_MS, type FeedbackBanner } from "@/store/game";

export interface InputBarProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: (value: string) => void;
  timeLeftMs: number;
  disabled?: boolean;
  isSubmitting?: boolean;
  feedback: FeedbackBanner | null;
  onClearFeedback: () => void;
  /** Re-focus input whenever prompt slot changes or feedback keeps user typing. */
  focusKey: string | number;
}

const RING_RADIUS = 24;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const FEEDBACK_CLEAR_MS = 1200;

/**
 * Bottom input bar matching input-bar.svg:
 * - SVG timer ring (cyan -> amber < 10s -> pink < 5s with 1px shake)
 * - Monospace input with maxLength=60, autofocus, autocomplete off
 * - Cyan time progress underline
 * - Pink SINK submit button
 */
export function InputBar({
  value,
  onChange,
  onSubmit,
  timeLeftMs,
  disabled = false,
  isSubmitting = false,
  feedback,
  onClearFeedback,
  focusKey,
}: InputBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [focusKey, disabled]);

  useEffect(() => {
    if (!feedback) return;

    // Keep typed answer highlighted so the player can immediately overtype.
    const el = inputRef.current;
    if (el && !disabled) {
      el.focus();
      el.select();
    }

    const timer = window.setTimeout(() => {
      onClearFeedback();
    }, FEEDBACK_CLEAR_MS);

    return () => window.clearTimeout(timer);
  }, [feedback, disabled, onClearFeedback]);

  const clampedMs = Math.max(0, Math.min(timeLeftMs, PROMPT_DURATION_MS));
  const fraction = clampedMs / PROMPT_DURATION_MS;
  const secondsLeft = Math.ceil(clampedMs / 1000);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - fraction);

  const isLow = secondsLeft < 10;
  const isCritical = secondsLeft < 5;

  const ringStroke = isCritical ? "#ff5c8a" : isLow ? "#ffb347" : "#5ee7ff";
  const ringTextClass = isCritical
    ? "text-bm-pink"
    : isLow
      ? "text-bm-amber"
      : "text-bm-cyan";

  const isInvalid = feedback?.kind === "invalid";
  const isAmbiguous = feedback?.kind === "ambiguous";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || isSubmitting) return;
    onSubmit(value);
  };

  return (
    <div className="relative z-30 mx-auto w-full max-w-[640px] px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-4 sm:pb-6">
      {feedback && (
        <div
          key={feedback.at}
          role="status"
          aria-live="polite"
          className={clsx(
            "mb-2 flex items-center justify-between border px-3 py-1.5 font-mono text-xs tracking-wide",
            isInvalid
              ? "border-bm-pink bg-bm-pink/15 text-bm-pink"
              : "border-bm-amber bg-bm-amber/15 text-bm-amber"
          )}
        >
          <span>{feedback.message}</span>
          <span className="text-[10px] tracking-[0.18em] uppercase opacity-80">
            TIMER RUNNING
          </span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        key={isInvalid ? `shake-${feedback?.at ?? 0}` : "steady"}
        className={clsx(
          "relative flex items-center gap-2 border-2 bg-bm-panel/95 p-2 shadow-[0_10px_30px_rgba(2,4,8,0.75)] transition-colors sm:gap-3 sm:p-2.5",
          isInvalid
            ? "bm-input-shake border-bm-pink"
            : isAmbiguous
              ? "border-bm-amber"
              : "border-bm-cyan"
        )}
      >
        <div
          className={clsx(
            "relative flex h-12 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-14",
            isCritical && !disabled && "bm-timer-shake"
          )}
          aria-label={`${secondsLeft} seconds remaining`}
        >
          <svg
            viewBox="0 0 60 60"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="30"
              cy="30"
              r={RING_RADIUS}
              fill="#0b1628"
              stroke="#1e3a5f"
              strokeWidth="4"
            />
            <circle
              cx="30"
              cy="30"
              r={RING_RADIUS}
              fill="none"
              stroke={ringStroke}
              strokeWidth="4"
              strokeLinecap="square"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <span
            data-testid="timer-seconds"
            className={clsx(
              "absolute font-mono text-sm font-bold tabular-nums sm:text-base",
              ringTextClass
            )}
          >
            {secondsLeft}
          </span>
        </div>

        <div className="relative min-w-0 flex-1">
          <label htmlFor="teardown-answer-input" className="sr-only">
            Type one engineering answer
          </label>
          <input
            ref={inputRef}
            id="teardown-answer-input"
            data-testid="answer-input"
            type="text"
            value={value}
            onChange={(e) => {
              unlockAudio();
              if (e.target.value !== value) {
                playKeyTick();
              }
              onChange(e.target.value);
            }}
            placeholder="type one answer…"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={60}
            disabled={disabled}
            className="w-full bg-transparent px-1 py-2 font-mono text-base text-bm-white placeholder:text-bm-dim focus:outline-none disabled:opacity-60 sm:text-lg"
          />
          <div
            aria-hidden="true"
            className="h-[2px] w-full overflow-hidden bg-bm-line/60"
          >
            <div
              className="h-full transition-[background-color] duration-150"
              style={{
                width: `${Math.round(fraction * 100)}%`,
                backgroundColor: ringStroke,
              }}
            />
          </div>
        </div>

        <button
          type="submit"
          data-testid="sink-button"
          disabled={disabled || isSubmitting}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center border-2 border-bm-pink bg-bm-pink px-4 py-2 font-pixel text-xs font-bold tracking-wider text-bm-bg uppercase transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-sm"
        >
          {isSubmitting ? "…" : "SINK"}
        </button>
      </form>
    </div>
  );
}
