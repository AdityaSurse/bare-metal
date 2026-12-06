"use client";

import { create } from "zustand";
import {
  ApiClientError,
  finishDaily,
  getArchiveDay,
  getDaily,
  getUnlimited,
  startDaily,
  submitDaily,
  submitUnlimited,
} from "@/lib/api/client";
import {
  PLAYER_STORAGE_KEY,
  getOrCreateStoredPlayerId,
  recordDailyResult,
} from "@/lib/player/profile";
import type {
  BestAnswerSummary,
  GuessSummaryItem,
  PublicPrompt,
  RunSummary,
} from "@/lib/api/types";
import {
  TIER_NAMES,
  depthNm,
  formatDepth,
  zoneForDepth,
  type TierIndex,
  type TierName,
} from "@/lib/scoring";
import { useDescentStore } from "@/lib/stores/descent-store";

export type GameMode = "daily" | "unlimited";

export type GamePhase =
  | "idle"
  | "loading"
  | "intro"
  | "prompt"
  | "submitting"
  | "reveal"
  | "finishing"
  | "results"
  | "error"
  | "alreadyPlayed";

export interface RevealData {
  status: "scored" | "timeout";
  slot: number;
  display: string | null;
  tierIndex: TierIndex | null;
  tierName: TierName | null;
  points: number;
  runScore: number;
  depthNm: number;
  pickRatePct?: number;
}

export interface FeedbackBanner {
  kind: "invalid" | "ambiguous";
  message: string;
  at: number;
}

export interface PendingSubmit {
  guess: string;
  elapsedMs: number;
}

interface PersistedDailyState {
  dailyNumber: number;
  slot: number;
  guesses: Array<GuessSummaryItem | null>;
  score: number;
  timeLeftMs: number;
}

export const PROMPT_DURATION_MS = 25_000;
export const MAX_SUBMIT_RETRIES = 3;
export const GAME_STORAGE_KEY = "bm:game:v1";
export { PLAYER_STORAGE_KEY };

const ALLOWED_TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  idle: ["loading"],
  loading: ["intro", "prompt", "finishing", "alreadyPlayed", "error"],
  intro: ["prompt", "idle"],
  prompt: ["submitting", "idle"],
  submitting: ["reveal", "prompt", "error", "idle"],
  reveal: ["prompt", "finishing", "idle"],
  finishing: ["results", "error", "idle"],
  results: ["loading", "idle"],
  error: ["loading", "submitting", "finishing", "idle"],
  alreadyPlayed: ["loading", "idle"],
};

function logTransition(from: GamePhase, to: GamePhase): void {
  if (process.env.NODE_ENV === "development") {
    console.debug(`[game] ${from} -> ${to}`);
  }
}

export function getOrCreatePlayerId(): string {
  return getOrCreateStoredPlayerId();
}

function readPersistedDaily(): PersistedDailyState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedDailyState>;
    if (
      typeof parsed.dailyNumber === "number" &&
      typeof parsed.slot === "number" &&
      Array.isArray(parsed.guesses) &&
      typeof parsed.score === "number"
    ) {
      return {
        dailyNumber: parsed.dailyNumber,
        slot: parsed.slot,
        guesses: parsed.guesses,
        score: parsed.score,
        timeLeftMs:
          typeof parsed.timeLeftMs === "number"
            ? Math.min(Math.max(parsed.timeLeftMs, 0), PROMPT_DURATION_MS)
            : PROMPT_DURATION_MS,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writePersistedDaily(state: PersistedDailyState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues.
  }
}

function clearPersistedDaily(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GAME_STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

function emptyGuesses(): Array<GuessSummaryItem | null> {
  return Array.from({ length: 7 }, () => null);
}

function buildLocalSummary(
  seed: number,
  score: number,
  guesses: ReadonlyArray<GuessSummaryItem | null>
): RunSummary {
  const items = guesses.filter((g): g is GuessSummaryItem => g !== null);
  const nm = depthNm(score);
  const zone = zoneForDepth(nm);

  let bestAnswer: BestAnswerSummary | null = null;
  for (const item of items) {
    if (
      item.display !== null &&
      item.tierIndex !== null &&
      item.tierName !== null &&
      (bestAnswer === null || item.points > bestAnswer.points)
    ) {
      bestAnswer = {
        slot: item.slot,
        promptId: item.promptId,
        display: item.display,
        tierIndex: item.tierIndex,
        tierName: item.tierName,
        points: item.points,
      };
    }
  }

  return {
    seed,
    score,
    depthNm: nm,
    depthFormatted: formatDepth(nm),
    zone,
    guesses: items,
    bestAnswer,
  };
}

export interface StartRunOptions {
  packId?: string | null;
  archiveDay?: number | null;
}

export interface GameStoreState {
  phase: GamePhase;
  mode: GameMode;
  runKey: string;
  packId: string | null;
  archiveDay: number | null;
  dailyNumber: number | null;
  prompts: PublicPrompt[];
  slot: number;
  guesses: Array<GuessSummaryItem | null>;
  score: number;
  depthNm: number;
  timeLeftMs: number;
  lastReveal: RevealData | null;
  feedback: FeedbackBanner | null;
  paused: boolean;
  retryCount: number;
  pendingSubmit: PendingSubmit | null;
  summary: RunSummary | null;
  error: string | null;
  playerId: string | null;

  start: (
    mode: GameMode,
    runKey: string,
    options?: StartRunOptions
  ) => Promise<void>;
  beginPrompt: () => void;
  submit: (text: string) => Promise<void>;
  retrySubmit: () => Promise<void>;
  tick: (ms: number) => void;
  timeout: (currentText?: string) => Promise<void>;
  next: () => Promise<void>;
  finish: () => Promise<void>;
  setPaused: (paused: boolean) => void;
  clearFeedback: () => void;
  reset: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => {
  let lastPersistAt = 0;

  function transition(
    nextPhase: GamePhase,
    patch: Partial<GameStoreState> = {}
  ): boolean {
    const current = get().phase;
    const allowed = ALLOWED_TRANSITIONS[current];
    if (!allowed.includes(nextPhase)) {
      if (process.env.NODE_ENV === "development") {
        console.warn(
          `[game] blocked invalid transition ${current} -> ${nextPhase}`
        );
      }
      return false;
    }

    logTransition(current, nextPhase);
    set({ ...patch, phase: nextPhase });
    return true;
  }

  function syncDailyPersistence(): void {
    const s = get();
    if (s.mode !== "daily" || s.dailyNumber === null) return;
    writePersistedDaily({
      dailyNumber: s.dailyNumber,
      slot: s.slot,
      guesses: s.guesses,
      score: s.score,
      timeLeftMs: s.timeLeftMs,
    });
  }

  async function executeSubmit(
    guessText: string,
    elapsedMs: number
  ): Promise<void> {
    const state = get();
    const playerId = state.playerId ?? getOrCreatePlayerId();
    const activePrompt = state.prompts[state.slot];
    if (!activePrompt) {
      transition("error", { error: "Missing prompt for active slot." });
      return;
    }

    try {
      const res =
        state.mode === "daily"
          ? await submitDaily({
              playerId,
              slot: state.slot,
              guess: guessText,
              clientElapsedMs: elapsedMs,
            })
          : await submitUnlimited(Number(state.runKey) || 1, {
              playerId,
              slot: state.slot,
              guess: guessText,
              clientElapsedMs: elapsedMs,
              ...(state.archiveDay ? { archive: true } : {}),
              ...(state.packId ? { pack: state.packId } : {}),
            });

      if (res.status !== "scored" && res.status !== "timeout") {
        if (get().timeLeftMs <= 0 && guessText.length > 0) {
          await executeSubmit("", 26_500);
          return;
        }
        const isInvalid = res.status === "invalid";
        transition("prompt", {
          pendingSubmit: null,
          retryCount: 0,
          feedback: {
            kind: isInvalid ? "invalid" : "ambiguous",
            message: isInvalid
              ? "bzzt! not on the datasheet"
              : "be more specific",
            at: Date.now(),
          },
        });
        return;
      }

      const nextGuesses = [...get().guesses];
      nextGuesses[state.slot] = {
        slot: state.slot,
        promptId: activePrompt.id,
        promptText: activePrompt.text,
        display: res.display,
        tierIndex: res.tierIndex,
        tierName: res.tierName,
        points: res.points,
        timedOut: res.status === "timeout",
      };

      const reveal: RevealData = {
        status: res.status,
        slot: state.slot,
        display: res.display,
        tierIndex: res.tierIndex,
        tierName: res.tierName,
        points: res.points,
        runScore: res.runScore,
        depthNm: res.depthNm,
        pickRatePct: res.status === "scored" ? res.pickRatePct : undefined,
      };

      useDescentStore.getState().setDepthNm(res.depthNm);

      transition("reveal", {
        guesses: nextGuesses,
        score: res.runScore,
        depthNm: res.depthNm,
        lastReveal: reveal,
        pendingSubmit: null,
        retryCount: 0,
        feedback: null,
      });

      syncDailyPersistence();
    } catch (err) {
      if (
        err instanceof ApiClientError &&
        err.status < 500 &&
        err.status !== 429
      ) {
        transition("error", {
          error: err.message,
          pendingSubmit: null,
        });
        return;
      }

      const nextRetry = get().retryCount + 1;
      transition("error", {
        error:
          err instanceof Error
            ? err.message
            : "Network error while submitting guess.",
        retryCount: nextRetry,
      });
    }
  }

  return {
    phase: "idle",
    mode: "daily",
    runKey: "1",
    packId: null,
    archiveDay: null,
    dailyNumber: null,
    prompts: [],
    slot: 0,
    guesses: emptyGuesses(),
    score: 0,
    depthNm: 10000,
    timeLeftMs: PROMPT_DURATION_MS,
    lastReveal: null,
    feedback: null,
    paused: false,
    retryCount: 0,
    pendingSubmit: null,
    summary: null,
    error: null,
    playerId: null,

    start: async (mode, runKey, options) => {
      const current = get().phase;
      if (
        current !== "idle" &&
        current !== "error" &&
        current !== "results" &&
        current !== "alreadyPlayed"
      ) {
        return;
      }

      const packId = options?.packId ?? null;
      const archiveDay = options?.archiveDay ?? null;

      const playerId = getOrCreatePlayerId();
      if (
        !transition("loading", {
          mode,
          runKey,
          packId,
          archiveDay,
          playerId,
          error: null,
          feedback: null,
          lastReveal: null,
          pendingSubmit: null,
          retryCount: 0,
          paused: false,
          summary: null,
        })
      ) {
        return;
      }

      try {
        if (mode === "daily") {
          const [dailyRes, startRes] = await Promise.all([
            getDaily(),
            startDaily({ playerId }),
          ]);

          if (startRes.alreadyPlayed) {
            clearPersistedDaily();
            useDescentStore.getState().setDepthNm(startRes.summary.depthNm);

            recordDailyResult(
              {
                dailyNumber:
                  startRes.summary.dailyNumber ?? dailyRes.dailyNumber,
                score: startRes.summary.score,
                depthNm: startRes.summary.depthNm,
                zone: startRes.summary.zone.zone,
              },
              dailyRes.dailyNumber
            );

            const restored = emptyGuesses();
            for (const g of startRes.summary.guesses) {
              restored[g.slot] = g;
            }

            transition("alreadyPlayed", {
              runKey: String(dailyRes.dailyNumber),
              dailyNumber: dailyRes.dailyNumber,
              prompts: dailyRes.prompts,
              guesses: restored,
              score: startRes.summary.score,
              depthNm: startRes.summary.depthNm,
              summary: startRes.summary,
              slot: 6,
              timeLeftMs: 0,
            });
            return;
          }

          const restored = emptyGuesses();
          for (const g of startRes.guesses) {
            restored[g.slot] = g;
          }

          const nm = depthNm(startRes.score);
          useDescentStore.getState().setDepthNm(nm);

          const saved = readPersistedDaily();
          const hasMidRunResume =
            saved !== null &&
            saved.dailyNumber === startRes.dailyNumber &&
            saved.slot === startRes.nextSlot;

          if (startRes.nextSlot >= 7) {
            set({
              runKey: String(startRes.dailyNumber),
              dailyNumber: startRes.dailyNumber,
              prompts: dailyRes.prompts,
              guesses: restored,
              score: startRes.score,
              depthNm: nm,
              slot: 6,
            });
            transition("finishing");
            await get().finish();
            return;
          }

          const resumeTime = hasMidRunResume
            ? saved.timeLeftMs
            : PROMPT_DURATION_MS;

          const isMidRun =
            startRes.nextSlot > 0 ||
            (hasMidRunResume && resumeTime < PROMPT_DURATION_MS);

          transition(isMidRun ? "prompt" : "intro", {
            runKey: String(startRes.dailyNumber),
            dailyNumber: startRes.dailyNumber,
            prompts: dailyRes.prompts,
            guesses: restored,
            score: startRes.score,
            depthNm: nm,
            slot: startRes.nextSlot,
            timeLeftMs: resumeTime,
          });
          syncDailyPersistence();
          return;
        }

        // Unlimited mode (random seed, themed pack, or archived daily)
        if (archiveDay) {
          const archiveRes = await getArchiveDay(archiveDay);
          useDescentStore.getState().setDepthNm(10000);

          transition("intro", {
            runKey: String(archiveRes.dailyNumber),
            dailyNumber: null,
            prompts: archiveRes.prompts,
            guesses: emptyGuesses(),
            score: 0,
            depthNm: 10000,
            slot: 0,
            timeLeftMs: PROMPT_DURATION_MS,
          });
          return;
        }

        const seed = Number(runKey) || 1;
        const unlimitedRes = await getUnlimited(seed, packId ?? undefined);
        useDescentStore.getState().setDepthNm(10000);

        transition("intro", {
          runKey: String(unlimitedRes.seed),
          dailyNumber: null,
          prompts: unlimitedRes.prompts,
          guesses: emptyGuesses(),
          score: 0,
          depthNm: 10000,
          slot: 0,
          timeLeftMs: PROMPT_DURATION_MS,
        });
      } catch (err) {
        transition("error", {
          error:
            err instanceof Error
              ? err.message
              : "Failed to load teardown prompts.",
        });
      }
    },

    beginPrompt: () => {
      transition("prompt", {
        timeLeftMs: PROMPT_DURATION_MS,
        feedback: null,
      });
      syncDailyPersistence();
    },

    submit: async (text) => {
      const state = get();
      if (state.phase !== "prompt") {
        return;
      }

      const elapsedMs = Math.max(
        0,
        Math.round(PROMPT_DURATION_MS - state.timeLeftMs)
      );

      if (
        !transition("submitting", {
          pendingSubmit: { guess: text, elapsedMs },
          feedback: null,
          error: null,
        })
      ) {
        return;
      }

      await executeSubmit(text, elapsedMs);
    },

    retrySubmit: async () => {
      const state = get();
      if (
        state.phase !== "error" ||
        !state.pendingSubmit ||
        state.retryCount > MAX_SUBMIT_RETRIES
      ) {
        return;
      }

      const { guess, elapsedMs } = state.pendingSubmit;
      if (!transition("submitting", { error: null })) {
        return;
      }

      await executeSubmit(guess, elapsedMs);
    },

    tick: (ms) => {
      const state = get();
      if (state.phase !== "prompt") return;
      if (state.mode === "unlimited" && state.paused) return;

      const nextTime = Math.max(0, state.timeLeftMs - Math.max(0, ms));
      set({ timeLeftMs: nextTime });

      if (state.mode === "daily") {
        const now = Date.now();
        if (now - lastPersistAt >= 500 || nextTime === 0) {
          lastPersistAt = now;
          syncDailyPersistence();
        }
      }
    },

    timeout: async (currentText = "") => {
      const state = get();
      if (state.phase !== "prompt") return;

      const trimmed = currentText.trim();
      const elapsedMs = trimmed.length > 0 ? PROMPT_DURATION_MS : 26_500;

      if (
        !transition("submitting", {
          timeLeftMs: 0,
          pendingSubmit: { guess: trimmed, elapsedMs },
          feedback: null,
          error: null,
        })
      ) {
        return;
      }

      await executeSubmit(trimmed, elapsedMs);
    },

    next: async () => {
      const state = get();
      if (state.phase !== "reveal") return;

      if (state.slot < 6) {
        transition("prompt", {
          slot: state.slot + 1,
          timeLeftMs: PROMPT_DURATION_MS,
          lastReveal: null,
          feedback: null,
        });
        syncDailyPersistence();
        return;
      }

      if (!transition("finishing")) return;
      await get().finish();
    },

    finish: async () => {
      const state = get();
      if (state.phase !== "finishing") return;

      try {
        if (state.mode === "daily") {
          const playerId = state.playerId ?? getOrCreatePlayerId();
          const summary = await finishDaily({ playerId });
          clearPersistedDaily();
          useDescentStore.getState().setDepthNm(summary.depthNm);
          if (summary.dailyNumber !== undefined) {
            recordDailyResult(
              {
                dailyNumber: summary.dailyNumber,
                score: summary.score,
                depthNm: summary.depthNm,
                zone: summary.zone.zone,
              },
              summary.dailyNumber
            );
          }
          transition("results", {
            summary,
            score: summary.score,
            depthNm: summary.depthNm,
            lastReveal: null,
          });
          return;
        }

        const summary = buildLocalSummary(
          Number(state.runKey) || 1,
          state.score,
          state.guesses
        );
        transition("results", {
          summary,
          lastReveal: null,
        });
      } catch (err) {
        transition("error", {
          error:
            err instanceof Error ? err.message : "Failed to finalize teardown.",
        });
      }
    },

    setPaused: (paused) => {
      set({ paused });
    },

    clearFeedback: () => {
      if (get().feedback !== null) {
        set({ feedback: null });
      }
    },

    reset: () => {
      const current = get().phase;
      if (current !== "idle") {
        logTransition(current, "idle");
      }
      useDescentStore.getState().resetToSurface();
      set({
        phase: "idle",
        mode: "daily",
        runKey: "1",
        packId: null,
        archiveDay: null,
        dailyNumber: null,
        prompts: [],
        slot: 0,
        guesses: emptyGuesses(),
        score: 0,
        depthNm: 10000,
        timeLeftMs: PROMPT_DURATION_MS,
        lastReveal: null,
        feedback: null,
        paused: false,
        retryCount: 0,
        pendingSubmit: null,
        summary: null,
        error: null,
      });
    },
  };
});

export function tierTitleForSpeech(tierIndex: TierIndex): string {
  const raw = TIER_NAMES[tierIndex];
  return raw.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
}
