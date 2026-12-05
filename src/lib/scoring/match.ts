import { normalise } from "./normalise";
import type { Answer, Prompt } from "./schema";

export type MatchResult =
  | { kind: "match"; answerId: string; viaTypo: boolean }
  | { kind: "none" }
  | { kind: "ambiguous" };

/**
 * Compute restricted Damerau-Levenshtein (optimal string alignment) edit distance.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;

  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let dist = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dist = Math.min(dist, dp[i - 2][j - 2] + 1);
      }

      dp[i][j] = dist;
    }
  }

  return dp[m][n];
}

function allowedEdits(length: number): number {
  if (length <= 4) return 0;
  if (length <= 8) return 1;
  return 2;
}

function candidateStrings(answer: Answer): string[] {
  const set = new Set<string>();
  const disp = normalise(answer.display);
  if (disp) set.add(disp);
  for (const alias of answer.aliases) {
    const norm = normalise(alias);
    if (norm) set.add(norm);
  }
  return Array.from(set);
}

/**
 * Match raw player input against a prompt's answers.
 * Exact normalised display/alias matches take precedence over typo matches.
 */
export function matchAnswer(prompt: Prompt, rawInput: string): MatchResult {
  const input = normalise(rawInput);
  if (!input) {
    return { kind: "none" };
  }

  const prepared = prompt.answers.map((answer) => ({
    answerId: answer.id,
    candidates: candidateStrings(answer),
  }));

  // Pass 1: exact normalised match.
  for (const entry of prepared) {
    if (entry.candidates.includes(input)) {
      return { kind: "match", answerId: entry.answerId, viaTypo: false };
    }
  }

  // Pass 2: typo match within Damerau-Levenshtein budget.
  let bestDistance = Infinity;
  const bestAnswerIds = new Set<string>();

  for (const entry of prepared) {
    for (const candidate of entry.candidates) {
      const budget = allowedEdits(Math.min(input.length, candidate.length));
      if (budget === 0) continue;

      if (Math.abs(input.length - candidate.length) > budget) continue;

      const dist = damerauLevenshtein(input, candidate);
      if (dist > budget) continue;

      if (dist < bestDistance) {
        bestDistance = dist;
        bestAnswerIds.clear();
        bestAnswerIds.add(entry.answerId);
      } else if (dist === bestDistance) {
        bestAnswerIds.add(entry.answerId);
      }
    }
  }

  if (bestAnswerIds.size === 0) {
    return { kind: "none" };
  }

  if (bestAnswerIds.size > 1) {
    return { kind: "ambiguous" };
  }

  const [answerId] = Array.from(bestAnswerIds);
  return { kind: "match", answerId, viaTypo: true };
}
