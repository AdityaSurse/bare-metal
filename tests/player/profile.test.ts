import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PLAYER_STORAGE_KEY,
  computeStatsFromHistory,
  readPlayerProfile,
  recordDailyResult,
  resetPlayerProfile,
} from "@/lib/player/profile";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
}

describe("player streaks & stats", () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    vi.stubGlobal("window", {
      localStorage: storage,
      crypto: {
        randomUUID: () => "22222222-2222-4222-8222-222222222222",
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("migrates legacy UUID strings and increases streak across two simulated consecutive days", () => {
    window.localStorage.setItem(
      PLAYER_STORAGE_KEY,
      "99999999-9999-4999-8999-999999999999"
    );

    const initial = readPlayerProfile(1);
    expect(initial.playerId).toBe("99999999-9999-4999-8999-999999999999");
    expect(initial.stats.currentStreak).toBe(0);

    // Day 1 completed
    const afterDay1 = recordDailyResult(
      { dailyNumber: 1, score: 350, depthNm: 31.6, zone: 4 },
      1
    );
    expect(afterDay1.stats.currentStreak).toBe(1);
    expect(afterDay1.stats.bestStreak).toBe(1);
    expect(afterDay1.stats.teardownsPlayed).toBe(1);

    // Simulate reload + Day 2 completed
    const afterReload = readPlayerProfile(2);
    expect(afterReload.stats.currentStreak).toBe(1);

    const afterDay2 = recordDailyResult(
      { dailyNumber: 2, score: 560, depthNm: 1.5, zone: 7 },
      2
    );
    expect(afterDay2.stats.currentStreak).toBe(2);
    expect(afterDay2.stats.bestStreak).toBe(2);
    expect(afterDay2.stats.teardownsPlayed).toBe(2);
    expect(afterDay2.stats.deepestNm).toBe(1.5);
    expect(afterDay2.stats.zoneHistogram[3]).toBe(1);
    expect(afterDay2.stats.zoneHistogram[6]).toBe(1);

    // Confirm reload preserves Day 2 streak
    const persisted = readPlayerProfile(2);
    expect(persisted.stats.currentStreak).toBe(2);
    expect(persisted.stats.bestStreak).toBe(2);
  });

  it("resets currentStreak when a day is missed while keeping bestStreak", () => {
    const stats = computeStatsFromHistory(
      [
        { dailyNumber: 1, score: 200, depthNm: 300, zone: 3 },
        { dailyNumber: 2, score: 400, depthNm: 12, zone: 5 },
      ],
      4 // Day 3 missed
    );

    expect(stats.currentStreak).toBe(0);
    expect(stats.bestStreak).toBe(2);
    expect(stats.teardownsPlayed).toBe(2);

    const reset = resetPlayerProfile();
    expect(reset.stats.teardownsPlayed).toBe(0);
  });
});
