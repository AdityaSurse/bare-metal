import { describe, expect, it } from "vitest";
import type { Prompt } from "@/lib/scoring/schema";
import {
  TIER_POINTS,
  curatedTierForFamiliarity,
  liveTierForPickRate,
  resolveTier,
  scoreGuess,
} from "@/lib/scoring/tier";

const PROMPT: Prompt = {
  id: "logic-family",
  text: "Name a logic family",
  category: "electronics",
  zoneHint: 6,
  answers: [
    { id: "ttl", display: "TTL", aliases: [], familiarity: 1 },
    { id: "nmos", display: "NMOS", aliases: [], familiarity: 2 },
    { id: "ecl", display: "ECL", aliases: [], familiarity: 3 },
    { id: "bicmos", display: "BiCMOS", aliases: [], familiarity: 4 },
    { id: "cml", display: "CML", aliases: [], familiarity: 5 },
    { id: "i2l", display: "I²L", aliases: ["iil"], familiarity: 6 },
    {
      id: "clever-pick",
      display: "SmartPick",
      aliases: [],
      familiarity: 5,
      clever: true,
    },
    { id: "server", display: "Server", aliases: [], familiarity: 2 },
    { id: "sender", display: "Sender", aliases: [], familiarity: 2 },
  ],
};

describe("tier resolution", () => {
  it("maps curated familiarity 1..6 to expected tiers", () => {
    expect(curatedTierForFamiliarity(1)).toBe(0); // HELLO WORLD
    expect(curatedTierForFamiliarity(2)).toBe(2); // TEXTBOOK
    expect(curatedTierForFamiliarity(3)).toBe(2); // TEXTBOOK
    expect(curatedTierForFamiliarity(4)).toBe(3); // DATASHEET
    expect(curatedTierForFamiliarity(5)).toBe(4); // ERRATA
    expect(curatedTierForFamiliarity(6)).toBe(5); // BARE METAL
    expect(TIER_POINTS).toEqual([10, 15, 30, 60, 85, 100]);
  });

  it("uses curated tier only when totalPicks < 30", () => {
    const i2l = PROMPT.answers.find((a) => a.id === "i2l")!;
    expect(resolveTier(i2l, { totalPicks: 29, answerPicks: { i2l: 29 } })).toBe(
      5
    );
  });

  it("lets live pick rate pull an answer down to a less rare tier, never up", () => {
    const ttl = PROMPT.answers.find((a) => a.id === "ttl")!;
    const i2l = PROMPT.answers.find((a) => a.id === "i2l")!;
    const ecl = PROMPT.answers.find((a) => a.id === "ecl")!;

    // f1 (HELLO WORLD) picked 0 times out of 1000 still stays HELLO WORLD (never more rare)
    expect(
      resolveTier(ttl, { totalPicks: 1000, answerPicks: { ttl: 0 } })
    ).toBe(0);

    // f3 (TEXTBOOK) picked 0 times out of 1000 stays TEXTBOOK
    expect(
      resolveTier(ecl, { totalPicks: 1000, answerPicks: { ecl: 0 } })
    ).toBe(2);

    // f6 (BARE METAL) picked by 3% (live = DATASHEET) gets pulled down to DATASHEET
    expect(resolveTier(i2l, { totalPicks: 100, answerPicks: { i2l: 3 } })).toBe(
      3
    );

    // f6 picked by 1% (live = ERRATA) gets pulled down to ERRATA
    expect(resolveTier(i2l, { totalPicks: 100, answerPicks: { i2l: 1 } })).toBe(
      4
    );

    // liveTier thresholds check
    expect(liveTierForPickRate(0.2)).toBe(0);
    expect(liveTierForPickRate(0.1)).toBe(2);
    expect(liveTierForPickRate(0.02)).toBe(3);
    expect(liveTierForPickRate(0.005)).toBe(4);
    expect(liveTierForPickRate(0.001)).toBe(5);
  });

  it("applies both COPY-PASTED rules (clever: true and DATASHEET+ with p >= 5%)", () => {
    const clever = PROMPT.answers.find((a) => a.id === "clever-pick")!;
    const bicmos = PROMPT.answers.find((a) => a.id === "bicmos")!;
    const ecl = PROMPT.answers.find((a) => a.id === "ecl")!;

    // Rule 1: clever flag -> COPY-PASTED (15) even with 0 total picks
    expect(resolveTier(clever, { totalPicks: 0, answerPicks: {} })).toBe(1);

    // Rule 2: DATASHEET (f4) picked >= 5% when totalPicks >= 30 -> COPY-PASTED (15)
    expect(
      resolveTier(bicmos, { totalPicks: 100, answerPicks: { bicmos: 5 } })
    ).toBe(1);

    // TEXTBOOK (f3) picked at 8% stays TEXTBOOK (rule only triggers for DATASHEET or rarer)
    expect(resolveTier(ecl, { totalPicks: 100, answerPicks: { ecl: 8 } })).toBe(
      2
    );
  });

  it("scores guesses and reports invalid or ambiguous outcomes", () => {
    expect(scoreGuess(PROMPT, "I²L")).toEqual({
      status: "scored",
      answerId: "i2l",
      display: "I²L",
      tier: "BARE METAL",
      tierIndex: 5,
      points: 100,
    });

    expect(scoreGuess(PROMPT, "SmartPick")).toEqual({
      status: "scored",
      answerId: "clever-pick",
      display: "SmartPick",
      tier: "COPY-PASTED",
      tierIndex: 1,
      points: 15,
    });

    expect(scoreGuess(PROMPT, "not a real answer")).toEqual({
      status: "invalid",
    });

    expect(scoreGuess(PROMPT, "senver")).toEqual({
      status: "ambiguous",
    });
  });
});
