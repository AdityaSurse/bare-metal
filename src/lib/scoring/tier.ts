import { matchAnswer } from "./match";
import type { Answer, Prompt } from "./schema";

export const TIER_NAMES = [
  "HELLO WORLD",
  "COPY-PASTED",
  "TEXTBOOK",
  "DATASHEET",
  "ERRATA",
  "BARE METAL",
] as const;

export type TierName = (typeof TIER_NAMES)[number];
export type TierIndex = 0 | 1 | 2 | 3 | 4 | 5;

export const TIER_POINTS: readonly [10, 15, 30, 60, 85, 100] = [
  10, 15, 30, 60, 85, 100,
] as const;

export const MIN_LIVE_PICKS = 30;

export interface PromptPickStats {
  totalPicks: number;
  answerPicks: Record<string, number>;
}

export type ScoreGuessResult =
  | {
      status: "scored";
      answerId: string;
      display: string;
      tier: TierName;
      tierIndex: TierIndex;
      points: number;
    }
  | { status: "invalid" }
  | { status: "ambiguous" };

const FAMILIARITY_TO_TIER: Record<number, TierIndex> = {
  1: 0, // HELLO WORLD
  2: 2, // TEXTBOOK
  3: 2, // TEXTBOOK
  4: 3, // DATASHEET
  5: 4, // ERRATA
  6: 5, // BARE METAL
};

export function curatedTierForFamiliarity(familiarity: number): TierIndex {
  return FAMILIARITY_TO_TIER[familiarity] ?? 0;
}

export function liveTierForPickRate(pickRate: number): TierIndex {
  if (pickRate >= 0.15) return 0; // HELLO WORLD
  if (pickRate >= 0.05) return 2; // TEXTBOOK
  if (pickRate >= 0.015) return 3; // DATASHEET
  if (pickRate >= 0.003) return 4; // ERRATA
  return 5; // BARE METAL
}

export function resolveTier(
  answer: Answer,
  stats: PromptPickStats = { totalPicks: 0, answerPicks: {} }
): TierIndex {
  const curated = curatedTierForFamiliarity(answer.familiarity);
  const hasLiveStats = stats.totalPicks >= MIN_LIVE_PICKS;
  const picks = stats.answerPicks[answer.id] ?? 0;
  const pickRate = hasLiveStats ? picks / stats.totalPicks : 0;

  // COPY-PASTED rule: clever flag, or DATASHEET+ curated answer picked by >= 5%.
  if (answer.clever || (hasLiveStats && curated >= 3 && pickRate >= 0.05)) {
    return 1;
  }

  if (!hasLiveStats) {
    return curated;
  }

  const live = liveTierForPickRate(pickRate);
  // Final tier is the less rare (lower index) of curated and live.
  return Math.min(curated, live) as TierIndex;
}

/**
 * Score a raw player guess for a prompt given live pick statistics.
 */
export function scoreGuess(
  prompt: Prompt,
  rawInput: string,
  stats: PromptPickStats = { totalPicks: 0, answerPicks: {} }
): ScoreGuessResult {
  const match = matchAnswer(prompt, rawInput);

  if (match.kind === "none") {
    return { status: "invalid" };
  }
  if (match.kind === "ambiguous") {
    return { status: "ambiguous" };
  }

  const answer = prompt.answers.find((item) => item.id === match.answerId);
  if (!answer) {
    return { status: "invalid" };
  }

  const tierIndex = resolveTier(answer, stats);
  return {
    status: "scored",
    answerId: answer.id,
    display: answer.display,
    tier: TIER_NAMES[tierIndex],
    tierIndex,
    points: TIER_POINTS[tierIndex],
  };
}
