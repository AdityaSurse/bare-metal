"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AnswerReveal,
  InputBar,
  PauseModal,
  PlayHud,
  PromptCard,
  ResultsView,
} from "@/components/play";
import { PixelButton, PixelHeading, PixelPanel, Volt } from "@/components/ui";
import { formatDepth, zoneForDepth } from "@/lib/scoring";
import { useSettingsStore } from "@/lib/settings/settings";
import {
  playBzzt,
  playResultsJingle,
  playSinkPress,
  playTierReveal,
  playTimerBeep,
  stopAmbientHum,
  unlockAudio,
  updateAmbientHum,
} from "@/lib/sound";
import {
  MAX_SUBMIT_RETRIES,
  tierTitleForSpeech,
  useGameStore,
  type GameMode,
} from "@/store/game";

export interface TeardownSessionProps {
  mode: GameMode;
  runKey: string;
  packId?: string | null;
  archiveDay?: number | null;
}

function formatSpokenDepth(nm: number): string {
  const formatted = formatDepth(nm);
  if (formatted.endsWith("µm")) {
    return `${formatted.slice(0, -2).trim()} micrometres`;
  }
  if (formatted.endsWith("nm")) {
    return `${formatted.slice(0, -2).trim()} nanometres`;
  }
  return formatted;
}

/**
 * Shared gameplay controller rendered by both /play and /unlimited.
 */
export function TeardownSession({
  mode,
  runKey,
  packId = null,
  archiveDay = null,
}: TeardownSessionProps) {
  const router = useRouter();

  const phase = useGameStore((s) => s.phase);
  const dailyNumber = useGameStore((s) => s.dailyNumber);
  const prompts = useGameStore((s) => s.prompts);
  const slot = useGameStore((s) => s.slot);
  const guesses = useGameStore((s) => s.guesses);
  const score = useGameStore((s) => s.score);
  const depthNm = useGameStore((s) => s.depthNm);
  const timeLeftMs = useGameStore((s) => s.timeLeftMs);
  const lastReveal = useGameStore((s) => s.lastReveal);
  const feedback = useGameStore((s) => s.feedback);
  const paused = useGameStore((s) => s.paused);
  const retryCount = useGameStore((s) => s.retryCount);
  const pendingSubmit = useGameStore((s) => s.pendingSubmit);
  const summary = useGameStore((s) => s.summary);
  const error = useGameStore((s) => s.error);
  const playerId = useGameStore((s) => s.playerId);

  const start = useGameStore((s) => s.start);
  const beginPrompt = useGameStore((s) => s.beginPrompt);
  const submit = useGameStore((s) => s.submit);
  const retrySubmit = useGameStore((s) => s.retrySubmit);
  const tick = useGameStore((s) => s.tick);
  const timeout = useGameStore((s) => s.timeout);
  const next = useGameStore((s) => s.next);
  const finish = useGameStore((s) => s.finish);
  const setPaused = useGameStore((s) => s.setPaused);
  const clearFeedback = useGameStore((s) => s.clearFeedback);
  const reset = useGameStore((s) => s.reset);

  const [draft, setDraft] = useState("");
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const [aberrateHud, setAberrateHud] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const announcedTenSecSlotRef = useRef<number | null>(null);
  const timedOutSlotRef = useRef<number | null>(null);
  const lastBeepKeyRef = useRef<string | null>(null);
  const lastPlayedRevealKeyRef = useRef<string | null>(null);
  const lastPlayedFeedbackAtRef = useRef<number | null>(null);
  const playedResultsForRunRef = useRef<boolean>(false);

  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const masterVolume = useSettingsStore((s) => s.masterVolume);

  // Reset and start run when route mode/runKey/pack/archive changes.
  useEffect(() => {
    reset();
    setDraft("");
    announcedTenSecSlotRef.current = null;
    timedOutSlotRef.current = null;
    lastBeepKeyRef.current = null;
    lastPlayedRevealKeyRef.current = null;
    playedResultsForRunRef.current = false;
    void start(mode, runKey, { packId, archiveDay });
  }, [mode, runKey, packId, archiveDay, start, reset]);

  // Clear local draft cleanly when entering a reveal.
  useEffect(() => {
    if (phase === "reveal") {
      setDraft("");
    }
  }, [phase, slot]);

  // Auto-advance the quick intro beat after 1.3s.
  useEffect(() => {
    if (phase !== "intro") return;
    const timer = window.setTimeout(() => {
      beginPrompt();
    }, 1300);
    return () => window.clearTimeout(timer);
  }, [phase, beginPrompt]);

  // BARE METAL tier triggers 800ms chromatic aberration on the HUD.
  useEffect(() => {
    if (phase !== "reveal" || lastReveal?.tierIndex !== 5) {
      setAberrateHud(false);
      return;
    }
    setAberrateHud(true);
    const timer = window.setTimeout(() => {
      setAberrateHud(false);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [phase, lastReveal]);

  // Audio synthesis feedback respecting sound settings.
  useEffect(() => {
    if (
      feedback?.kind === "invalid" &&
      feedback.at !== lastPlayedFeedbackAtRef.current
    ) {
      lastPlayedFeedbackAtRef.current = feedback.at;
      playBzzt();
    }
  }, [feedback]);

  useEffect(() => {
    if (phase !== "reveal" || !lastReveal) return;
    const key = `${runKey}-${lastReveal.slot}-${lastReveal.status}`;
    if (lastPlayedRevealKeyRef.current !== key) {
      lastPlayedRevealKeyRef.current = key;
      playTierReveal(lastReveal.tierIndex);
    }
  }, [phase, lastReveal, runKey]);

  useEffect(() => {
    if (phase === "results" && !playedResultsForRunRef.current) {
      playedResultsForRunRef.current = true;
      playResultsJingle();
    }
  }, [phase]);

  // Zone-responsive filtered-noise ambient hum during active descent phases.
  useEffect(() => {
    const active =
      (phase === "prompt" || phase === "submitting" || phase === "reveal") &&
      !paused &&
      soundEnabled &&
      masterVolume > 0;
    const zoneIndex = zoneForDepth(depthNm).zone - 1;
    updateAmbientHum(zoneIndex, active);
  }, [phase, paused, depthNm, soundEnabled, masterVolume]);

  useEffect(() => {
    return () => stopAmbientHum();
  }, []);

  // Wall-clock rAF timer loop.
  useEffect(() => {
    if (phase !== "prompt") return;

    let frameId = 0;
    let lastEpoch = Date.now();

    const step = () => {
      const now = Date.now();
      const delta = now - lastEpoch;
      lastEpoch = now;

      const storeState = useGameStore.getState();
      if (storeState.phase !== "prompt") {
        return;
      }

      if (!(storeState.mode === "unlimited" && storeState.paused)) {
        const beforeMs = storeState.timeLeftMs;
        tick(delta);
        const afterMs = Math.max(0, beforeMs - Math.max(0, delta));

        if (
          afterMs <= 10_000 &&
          afterMs > 0 &&
          announcedTenSecSlotRef.current !== storeState.slot
        ) {
          announcedTenSecSlotRef.current = storeState.slot;
          setLiveAnnouncement("10 seconds left");
        }

        const secs = Math.ceil(afterMs / 1000);
        if (secs >= 1 && secs <= 5 && afterMs > 0) {
          const beepKey = `${storeState.slot}-${secs}`;
          if (lastBeepKeyRef.current !== beepKey) {
            lastBeepKeyRef.current = beepKey;
            playTimerBeep(secs);
          }
        }

        if (afterMs <= 0 && timedOutSlotRef.current !== storeState.slot) {
          timedOutSlotRef.current = storeState.slot;
          void timeout(draftRef.current);
          return;
        }
      }

      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [phase, slot, tick, timeout]);

  // Screen-reader aria-live announcements.
  const activePrompt = prompts[slot] ?? null;
  useEffect(() => {
    if (phase === "prompt" && activePrompt) {
      setLiveAnnouncement(`Prompt ${slot + 1} of 7. ${activePrompt.text}`);
    }
  }, [phase, slot, activePrompt]);

  useEffect(() => {
    if (phase !== "reveal" || !lastReveal) return;
    if (lastReveal.status === "scored" && lastReveal.tierIndex !== null) {
      const tierSpeech = tierTitleForSpeech(lastReveal.tierIndex);
      const depthSpeech = formatSpokenDepth(lastReveal.depthNm);
      setLiveAnnouncement(
        `${lastReveal.display}. ${tierSpeech}, ${lastReveal.points} points. Depth ${depthSpeech}.`
      );
    } else {
      setLiveAnnouncement("Time expired. 0 points.");
    }
  }, [phase, lastReveal]);

  // Keyboard shortcuts: Esc toggles pause overlay, Enter advances intro/reveal.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (phase === "prompt" || phase === "reveal") {
          event.preventDefault();
          setPaused(!useGameStore.getState().paused);
        }
        return;
      }

      if (event.key === "Enter" && !useGameStore.getState().paused) {
        if (phase === "intro") {
          event.preventDefault();
          beginPrompt();
        } else if (phase === "reveal") {
          event.preventDefault();
          void next();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, beginPrompt, next, setPaused]);

  const completedCount = useMemo(
    () => guesses.filter((g) => g !== null).length,
    [guesses]
  );

  const handleSubmit = useCallback(
    (text: string) => {
      if (phase !== "prompt") return;
      if (text.trim().length === 0) return;
      unlockAudio();
      playSinkPress();
      void submit(text);
    },
    [phase, submit]
  );

  const handleContinueReveal = useCallback(() => {
    if (phase !== "reveal") return;
    void next();
  }, [phase, next]);

  const handleNextUnlimited = useCallback(() => {
    const nextSeed = (Number(runKey) || 1) + 1;
    const params = new URLSearchParams({ seed: String(nextSeed) });
    if (packId) {
      params.set("pack", packId);
    }
    router.push(`/unlimited?${params.toString()}`);
  }, [router, runKey, packId]);

  const handlePlayUnlimited = useCallback(() => {
    router.push("/unlimited?seed=1");
  }, [router]);

  const showGameplayChrome =
    phase === "intro" ||
    phase === "prompt" ||
    phase === "submitting" ||
    phase === "reveal" ||
    phase === "finishing";

  const canRetrySubmit =
    phase === "error" &&
    pendingSubmit !== null &&
    retryCount <= MAX_SUBMIT_RETRIES;

  const modeBanner =
    mode === "daily" && dailyNumber !== null
      ? `TEARDOWN #${String(dailyNumber).padStart(3, "0")}`
      : archiveDay
        ? `ARCHIVE TEARDOWN #${String(archiveDay).padStart(3, "0")}`
        : packId
          ? `PACK · ${packId.toUpperCase()} · #${runKey}`
          : `ENDLESS TEARDOWN #${runKey}`;

  return (
    <main className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-hidden">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {showGameplayChrome || canRetrySubmit ? (
        <PlayHud
          depthNm={depthNm}
          score={score}
          slot={slot}
          completedCount={completedCount}
          aberrate={aberrateHud}
          showPauseButton={phase === "prompt" || phase === "reveal"}
          onPause={() => setPaused(!paused)}
        />
      ) : (
        <div className="h-14" aria-hidden="true" />
      )}

      <div className="relative z-20 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-3 py-4 sm:px-6">
        {(phase === "idle" || phase === "loading" || phase === "finishing") && (
          <PixelPanel className="w-full max-w-md text-center">
            <div className="flex flex-col items-center gap-3 py-2">
              <Volt size={72} />
              <PixelHeading
                as="h1"
                className="text-base text-bm-cyan sm:text-lg"
              >
                {phase === "finishing"
                  ? "SEALED AT DEPTH…"
                  : "INITIALIZING TEARDOWN…"}
              </PixelHeading>
              <p className="font-mono text-xs text-bm-dim">{modeBanner}</p>
            </div>
          </PixelPanel>
        )}

        {phase === "intro" && (
          <PixelPanel className="bm-card-slide-down w-full max-w-md text-center">
            <div className="flex flex-col items-center gap-3 py-2">
              <Volt size={84} />
              <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
                {modeBanner}
              </p>
              <PixelHeading as="h1" className="text-xl sm:text-2xl">
                PREPARE TO DESCEND
              </PixelHeading>
              <p className="font-mono text-xs text-bm-dim">
                7 prompts · 25s each · rarer answers sink deeper
              </p>
              <PixelButton
                variant="primary"
                onClick={beginPrompt}
                className="mt-2"
              >
                DROP IN (ENTER)
              </PixelButton>
            </div>
          </PixelPanel>
        )}

        {(phase === "prompt" || phase === "submitting" || phase === "reveal") &&
          activePrompt && (
            <div className="flex w-full flex-col items-center">
              <h1 className="sr-only">{modeBanner}</h1>
              <PromptCard
                slot={slot}
                text={activePrompt.text}
                category={activePrompt.category}
              />

              {phase === "reveal" && lastReveal && (
                <AnswerReveal
                  reveal={lastReveal}
                  onContinue={handleContinueReveal}
                />
              )}
            </div>
          )}

        {phase === "error" && (
          <PixelPanel className="w-full max-w-md">
            <div className="flex flex-col items-center gap-3 text-center">
              <p className="font-mono text-[11px] tracking-[0.25em] text-bm-pink uppercase">
                TRANSMISSION FAULT
              </p>
              <PixelHeading as="h1" className="text-lg">
                {canRetrySubmit ? "TIMER PAUSED ON SLOT" : "SIGNAL LOST"}
              </PixelHeading>
              <p className="font-mono text-xs text-bm-white/85">
                {error ?? "Could not reach the teardown server."}
              </p>

              <div className="mt-2 flex w-full flex-col gap-2">
                {canRetrySubmit ? (
                  <PixelButton
                    variant="danger"
                    onClick={() => void retrySubmit()}
                  >
                    RETRY SUBMIT ({retryCount}/{MAX_SUBMIT_RETRIES})
                  </PixelButton>
                ) : (
                  <PixelButton
                    variant="primary"
                    onClick={() => {
                      if (
                        pendingSubmit === null &&
                        prompts.length === 7 &&
                        slot === 6 &&
                        guesses[6] !== null
                      ) {
                        void finish();
                      } else {
                        void start(mode, runKey, { packId, archiveDay });
                      }
                    }}
                  >
                    RECONNECT
                  </PixelButton>
                )}
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center justify-center border border-bm-line px-4 font-mono text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan hover:text-bm-white"
                >
                  RETURN TO SURFACE
                </Link>
              </div>
            </div>
          </PixelPanel>
        )}

        {(phase === "results" || phase === "alreadyPlayed") && summary && (
          <ResultsView
            summary={summary}
            mode={mode}
            playerId={playerId}
            packId={packId}
            archiveDay={archiveDay}
            alreadyPlayed={phase === "alreadyPlayed"}
            onPlayUnlimited={handlePlayUnlimited}
            onNextTeardown={
              mode === "unlimited" ? handleNextUnlimited : undefined
            }
          />
        )}
      </div>

      {phase === "prompt" || phase === "submitting" ? (
        <InputBar
          value={draft}
          onChange={setDraft}
          onSubmit={handleSubmit}
          timeLeftMs={timeLeftMs}
          disabled={phase === "submitting"}
          isSubmitting={phase === "submitting"}
          feedback={feedback}
          onClearFeedback={clearFeedback}
          focusKey={`${runKey}-${packId ?? ""}-${archiveDay ?? ""}-${slot}`}
        />
      ) : (
        <div className="h-4" aria-hidden="true" />
      )}

      <PauseModal
        open={paused && (phase === "prompt" || phase === "reveal")}
        mode={mode}
        onResume={() => setPaused(false)}
        onRestartUnlimited={
          mode === "unlimited"
            ? () => {
                setPaused(false);
                handleNextUnlimited();
              }
            : undefined
        }
      />
    </main>
  );
}
