import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { dailyNumber, pickDailyPrompts } from "@/lib/scoring/daily";
import {
  PackSchema,
  type Category,
  type Pack,
  type Prompt,
} from "@/lib/scoring/schema";

const CATEGORIES: readonly Category[] = [
  "electronics",
  "cs",
  "embedded",
  "semiconductor",
  "math",
  "tools",
];

function makeLargePacks(count: number): Pack[] {
  const prompts: Prompt[] = [];
  for (let i = 0; i < count; i++) {
    prompts.push({
      id: `p-${i}`,
      text: `Prompt ${i}`,
      category: CATEGORIES[i % CATEGORIES.length],
      zoneHint: ((i % 9) + 1) as Prompt["zoneHint"],
      answers: [
        { id: `a-${i}`, display: `Ans ${i}`, aliases: [], familiarity: 1 },
      ],
    });
  }

  return [
    {
      id: "sim",
      name: "Simulated",
      description: "Synthetic pack for 365-day validation",
      prompts,
    },
  ];
}

function loadRealPacks(): Pack[] {
  const files = ["core.json", "embedded.json", "semiconductor.json"];
  return files.map((file) => {
    const raw = readFileSync(
      path.resolve(process.cwd(), "data/packs", file),
      "utf8"
    );
    return PackSchema.parse(JSON.parse(raw));
  });
}

describe("daily picker", () => {
  it("computes dailyNumber from 2026-12-05 in Asia/Kolkata timezone", () => {
    // 2026-12-05 00:01 IST = 2026-12-04T18:31:00Z -> Day 1
    expect(dailyNumber(new Date("2026-12-04T18:31:00Z"))).toBe(1);
    // 2026-12-05 23:59 IST = 2026-12-05T18:29:00Z -> Day 1
    expect(dailyNumber(new Date("2026-12-05T18:29:00Z"))).toBe(1);
    // 2026-12-06 00:00 IST = 2026-12-05T18:30:00Z -> Day 2
    expect(dailyNumber(new Date("2026-12-05T18:30:00Z"))).toBe(2);
    // 2026-12-15 IST -> Day 11
    expect(dailyNumber(new Date("2026-12-15T10:00:00+05:30"))).toBe(11);
  });

  it("is deterministic for the same dailyNumber and seed packs", () => {
    const packs = loadRealPacks();
    const runA = pickDailyPrompts(42, packs);
    const runB = pickDailyPrompts(42, packs);

    expect(runA).toEqual(runB);
    expect(runA).toHaveLength(7);
    expect(new Set(runA).size).toBe(7);

    const promptMap = new Map(
      packs.flatMap((pack) => pack.prompts).map((p) => [p.id, p])
    );
    const categories = new Set(runA.map((id) => promptMap.get(id)?.category));
    expect(categories.size).toBeGreaterThanOrEqual(3);
  });

  it("never repeats a prompt within 30 days over 365 simulated days and covers >= 3 categories", () => {
    const packs = makeLargePacks(220);
    const promptById = new Map(packs[0].prompts.map((p) => [p.id, p]));
    const lastSeen = new Map<string, number>();

    for (let day = 1; day <= 365; day++) {
      const ids = pickDailyPrompts(day, packs);
      expect(ids).toHaveLength(7);
      expect(new Set(ids).size).toBe(7);

      const categories = new Set(ids.map((id) => promptById.get(id)?.category));
      expect(categories.size).toBeGreaterThanOrEqual(3);

      for (const id of ids) {
        const prev = lastSeen.get(id);
        if (prev !== undefined) {
          expect(day - prev).toBeGreaterThanOrEqual(30);
        }
        lastSeen.set(id, day);
      }
    }
  });

  it("throws when fewer than 7 unique prompts exist", () => {
    const tinyPacks = makeLargePacks(5);
    expect(() => pickDailyPrompts(1, tinyPacks)).toThrow();
  });
});
