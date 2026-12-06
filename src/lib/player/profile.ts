import { depthNm, formatDepth, zoneForDepth } from "@/lib/scoring";

export const PLAYER_STORAGE_KEY = "bm:player:v1";

export interface DailyHistoryEntry {
  dailyNumber: number;
  score: number;
  depthNm: number;
  zone: number;
}

export interface PlayerStats {
  currentStreak: number;
  bestStreak: number;
  teardownsPlayed: number;
  averageDepthNm: number | null;
  averageDepthFormatted: string;
  deepestNm: number | null;
  deepestFormatted: string;
  zoneHistogram: number[];
}

export interface PlayerProfile {
  playerId: string;
  dailyHistory: DailyHistoryEntry[];
  stats: PlayerStats;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function createUuid(): string {
  if (
    typeof window !== "undefined" &&
    window.crypto &&
    typeof window.crypto.randomUUID === "function"
  ) {
    return window.crypto.randomUUID();
  }
  return "00000000-0000-4000-8000-000000000000";
}

/**
 * Compute streaks, average depth (geometric mean matching log scale, fallback arithmetic if needed),
 * deepest ever, and 9-zone histogram from deduplicated daily history entries.
 */
export function computeStatsFromHistory(
  entries: readonly DailyHistoryEntry[],
  todayDailyNumber?: number
): PlayerStats {
  const byDay = new Map<number, DailyHistoryEntry>();
  for (const entry of entries) {
    if (
      Number.isInteger(entry.dailyNumber) &&
      entry.dailyNumber >= 1 &&
      Number.isFinite(entry.score)
    ) {
      byDay.set(entry.dailyNumber, entry);
    }
  }

  const sorted = Array.from(byDay.values()).sort(
    (a, b) => a.dailyNumber - b.dailyNumber
  );

  const histogram = Array.from({ length: 9 }, () => 0);

  if (sorted.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      teardownsPlayed: 0,
      averageDepthNm: null,
      averageDepthFormatted: "—",
      deepestNm: null,
      deepestFormatted: "—",
      zoneHistogram: histogram,
    };
  }

  let bestStreak = 0;
  let runningStreak = 0;
  let prevDay: number | null = null;
  let deepestNm = Infinity;
  let sumDepth = 0;

  for (const entry of sorted) {
    const nm =
      Number.isFinite(entry.depthNm) && entry.depthNm > 0
        ? entry.depthNm
        : depthNm(entry.score);
    const zone =
      entry.zone >= 1 && entry.zone <= 9 ? entry.zone : zoneForDepth(nm).zone;

    histogram[zone - 1] += 1;
    deepestNm = Math.min(deepestNm, nm);
    sumDepth += nm;

    if (prevDay !== null && entry.dailyNumber === prevDay + 1) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > bestStreak) {
      bestStreak = runningStreak;
    }
    prevDay = entry.dailyNumber;
  }

  // Current streak stays active if the latest completed teardown is today or yesterday (when todayDailyNumber is provided).
  let currentStreak = runningStreak;
  if (
    todayDailyNumber !== undefined &&
    prevDay !== null &&
    todayDailyNumber - prevDay > 1
  ) {
    currentStreak = 0;
  }

  const averageDepthNm = sumDepth / sorted.length;

  return {
    currentStreak,
    bestStreak,
    teardownsPlayed: sorted.length,
    averageDepthNm,
    averageDepthFormatted: formatDepth(averageDepthNm),
    deepestNm,
    deepestFormatted: formatDepth(deepestNm),
    zoneHistogram: histogram,
  };
}

function normalizeProfile(
  playerId: string,
  history: readonly DailyHistoryEntry[],
  todayDailyNumber?: number
): PlayerProfile {
  const byDay = new Map<number, DailyHistoryEntry>();
  for (const item of history) {
    if (
      item &&
      typeof item.dailyNumber === "number" &&
      item.dailyNumber >= 1 &&
      typeof item.score === "number"
    ) {
      const nm =
        typeof item.depthNm === "number" && item.depthNm > 0
          ? item.depthNm
          : depthNm(item.score);
      const zone =
        typeof item.zone === "number" && item.zone >= 1 && item.zone <= 9
          ? item.zone
          : zoneForDepth(nm).zone;
      byDay.set(item.dailyNumber, {
        dailyNumber: item.dailyNumber,
        score: item.score,
        depthNm: nm,
        zone,
      });
    }
  }

  const sorted = Array.from(byDay.values()).sort(
    (a, b) => a.dailyNumber - b.dailyNumber
  );

  return {
    playerId,
    dailyHistory: sorted,
    stats: computeStatsFromHistory(sorted, todayDailyNumber),
  };
}

/**
 * Read "bm:player:v1" from localStorage, migrating legacy raw UUID strings seamlessly.
 */
export function readPlayerProfile(todayDailyNumber?: number): PlayerProfile {
  if (typeof window === "undefined") {
    return normalizeProfile(
      "00000000-0000-4000-8000-000000000000",
      [],
      todayDailyNumber
    );
  }

  const raw = window.localStorage.getItem(PLAYER_STORAGE_KEY);
  if (!raw) {
    const fresh = normalizeProfile(createUuid(), [], todayDailyNumber);
    writePlayerProfile(fresh);
    return fresh;
  }

  if (UUID_PATTERN.test(raw.trim())) {
    const migrated = normalizeProfile(raw.trim(), [], todayDailyNumber);
    writePlayerProfile(migrated);
    return migrated;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    if (
      parsed &&
      typeof parsed.playerId === "string" &&
      parsed.playerId.length >= 32
    ) {
      const history = Array.isArray(parsed.dailyHistory)
        ? parsed.dailyHistory
        : [];
      return normalizeProfile(parsed.playerId, history, todayDailyNumber);
    }
  } catch {
    // Fall through to recreate cleanly if corrupted.
  }

  const fallback = normalizeProfile(createUuid(), [], todayDailyNumber);
  writePlayerProfile(fallback);
  return fallback;
}

export function writePlayerProfile(profile: PlayerProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues.
  }
}

export function getOrCreateStoredPlayerId(): string {
  return readPlayerProfile().playerId;
}

/**
 * Record a completed daily run in bm:player:v1 idempotently and recompute streaks/stats.
 */
export function recordDailyResult(
  entry: DailyHistoryEntry,
  todayDailyNumber?: number
): PlayerProfile {
  const current = readPlayerProfile(todayDailyNumber);
  const next = normalizeProfile(
    current.playerId,
    [...current.dailyHistory, entry],
    todayDailyNumber
  );
  writePlayerProfile(next);
  return next;
}

/**
 * Merge server-mirrored history entries with local history and persist back to bm:player:v1.
 */
export function mergeServerHistory(
  playerId: string,
  serverEntries: readonly DailyHistoryEntry[],
  todayDailyNumber?: number
): PlayerProfile {
  const local = readPlayerProfile(todayDailyNumber);
  const baseEntries = local.playerId === playerId ? local.dailyHistory : [];
  const merged = normalizeProfile(
    playerId,
    [...baseEntries, ...serverEntries],
    todayDailyNumber
  );
  writePlayerProfile(merged);
  return merged;
}

export function resetPlayerProfile(): PlayerProfile {
  const fresh = normalizeProfile(createUuid(), []);
  writePlayerProfile(fresh);
  return fresh;
}
