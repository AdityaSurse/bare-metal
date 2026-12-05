import type { Category, Pack, Prompt } from "./schema";

const LAUNCH_UTC_DAY = Date.UTC(2026, 11, 5); // 2026-12-05
const MS_PER_DAY = 86_400_000;
const PROMPTS_PER_DAY = 7;
const NO_REPEAT_WINDOW_DAYS = 30;
const MIN_CATEGORIES_PER_DAY = 3;

/**
 * Compute the 1-based teardown number from a Date in Asia/Kolkata timezone.
 */
export function dailyNumber(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  const istUtcDay = Date.UTC(year, month - 1, day);
  return Math.floor((istUtcDay - LAUNCH_UTC_DAY) / MS_PER_DAY) + 1;
}

/**
 * Deterministic 32-bit seeded PRNG (mulberry32).
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectDayPrompts(
  pool: readonly Prompt[],
  day: number,
  lastUsedDay: Map<string, number>
): Prompt[] {
  const rng = mulberry32(0x9e3779b9 ^ Math.imul(day, 0x85ebca6b));

  // Prompts not used within the last 30 days (d - lastUsed >= 30).
  const strictlyEligible = pool.filter(
    (p) => day - (lastUsedDay.get(p.id) ?? -Infinity) >= NO_REPEAT_WINDOW_DAYS
  );

  let candidates: Prompt[];
  if (strictlyEligible.length >= PROMPTS_PER_DAY) {
    // Shuffle, then bias toward least-recently-used so categories don't starve.
    const shuffled = shuffleWithRng(strictlyEligible, rng);
    shuffled.sort((a, b) => {
      const ageA = day - (lastUsedDay.get(a.id) ?? -1000);
      const ageB = day - (lastUsedDay.get(b.id) ?? -1000);
      return Math.min(ageB, 1000) - Math.min(ageA, 1000);
    });
    candidates = shuffled;
  } else {
    // Pool smaller than 30 * 7: fall back to maximizing cooldown across all prompts.
    const shuffled = shuffleWithRng(pool, rng);
    shuffled.sort((a, b) => {
      const usedA = lastUsedDay.get(a.id) ?? -Infinity;
      const usedB = lastUsedDay.get(b.id) ?? -Infinity;
      return usedA - usedB;
    });
    candidates = shuffled;
  }

  const chosen: Prompt[] = [];
  const chosenIds = new Set<string>();
  const usedCategories = new Set<Category>();

  // First ensure at least 3 distinct categories when available in candidates.
  for (const prompt of candidates) {
    if (usedCategories.size >= MIN_CATEGORIES_PER_DAY) break;
    if (!usedCategories.has(prompt.category)) {
      chosen.push(prompt);
      chosenIds.add(prompt.id);
      usedCategories.add(prompt.category);
    }
  }

  // Fill remaining slots up to 7.
  for (const prompt of candidates) {
    if (chosen.length >= PROMPTS_PER_DAY) break;
    if (!chosenIds.has(prompt.id)) {
      chosen.push(prompt);
      chosenIds.add(prompt.id);
      usedCategories.add(prompt.category);
    }
  }

  return shuffleWithRng(chosen, rng);
}

/**
 * Deterministically pick 7 prompt IDs for a given teardown number.
 * Avoids repeating any prompt within 30 days when pool size permits,
 * and spans at least 3 distinct categories per day.
 */
export function pickDailyPrompts(
  targetDailyNumber: number,
  packs: readonly Pack[]
): string[] {
  const deduped = new Map<string, Prompt>();
  for (const pack of packs) {
    for (const prompt of pack.prompts) {
      if (!deduped.has(prompt.id)) {
        deduped.set(prompt.id, prompt);
      }
    }
  }

  const pool = Array.from(deduped.values());
  if (pool.length < PROMPTS_PER_DAY) {
    throw new Error(
      `Expected at least ${PROMPTS_PER_DAY} unique prompts, found ${pool.length}.`
    );
  }

  const totalDays = Math.max(1, Math.floor(targetDailyNumber));
  const lastUsedDay = new Map<string, number>();
  let latest: Prompt[] = [];

  for (let day = 1; day <= totalDays; day++) {
    latest = selectDayPrompts(pool, day, lastUsedDay);
    for (const prompt of latest) {
      lastUsedDay.set(prompt.id, day);
    }
  }

  return latest.map((p) => p.id);
}
