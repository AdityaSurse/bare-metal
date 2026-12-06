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
  id: "bridge-type",
  text: "Name a type of bridge",
  category: "civil",
  zoneHint: 2,
  answers: [
    { id: "beam", display: "Beam bridge", aliases: ["beam"], familiarity: 1 },
    {
      id: "truss",
      display: "Truss bridge",
      aliases: ["truss"],
      familiarity: 2,
    },
    {
      id: "cantilever",
      display: "Cantilever bridge",
      aliases: ["cantilever"],
      familiarity: 3,
    },
    {
      id: "bascule",
      display: "Bascule bridge",
      aliases: ["bascule"],
      familiarity: 4,
    },
    {
      id: "bailey",
      display: "Bailey bridge",
      aliases: ["bailey"],
      familiarity: 5,
    },
    {
      id: "extradosed",
      display: "Extradosed bridge",
      aliases: ["extradosed"],
      familiarity: 6,
    },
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
    const extradosed = PROMPT.answers.find((a) => a.id === "extradosed")!;
    expect(
      resolveTier(extradosed, {
        totalPicks: 29,
        answerPicks: { extradosed: 29 },
      })
    ).toBe(5);
  });

  it("lets live pick rate pull an answer down to a less rare tier, never up", () => {
    const beam = PROMPT.answers.find((a) => a.id === "beam")!;
    const extradosed = PROMPT.answers.find((a) => a.id === "extradosed")!;
    const cantilever = PROMPT.answers.find((a) => a.id === "cantilever")!;

    // f1 (HELLO WORLD) picked 0 times out of 1000 still stays HELLO WORLD
    expect(
      resolveTier(beam, { totalPicks: 1000, answerPicks: { beam: 0 } })
    ).toBe(0);

    // f3 (TEXTBOOK) picked 0 times out of 1000 stays TEXTBOOK
    expect(
      resolveTier(cantilever, {
        totalPicks: 1000,
        answerPicks: { cantilever: 0 },
      })
    ).toBe(2);

    // f6 (BARE METAL) picked by 3% (live = DATASHEET) gets pulled down to DATASHEET
    expect(
      resolveTier(extradosed, {
        totalPicks: 100,
        answerPicks: { extradosed: 3 },
      })
    ).toBe(3);

    // f6 picked by 1% (live = ERRATA) gets pulled down to ERRATA
    expect(
      resolveTier(extradosed, {
        totalPicks: 100,
        answerPicks: { extradosed: 1 },
      })
    ).toBe(4);

    // liveTier thresholds check
    expect(liveTierForPickRate(0.2)).toBe(0);
    expect(liveTierForPickRate(0.1)).toBe(2);
    expect(liveTierForPickRate(0.02)).toBe(3);
    expect(liveTierForPickRate(0.005)).toBe(4);
    expect(liveTierForPickRate(0.001)).toBe(5);
  });

  it("applies both COPY-PASTED rules (clever: true and DATASHEET+ with p >= 5%)", () => {
    const clever = PROMPT.answers.find((a) => a.id === "clever-pick")!;
    const bascule = PROMPT.answers.find((a) => a.id === "bascule")!;
    const cantilever = PROMPT.answers.find((a) => a.id === "cantilever")!;

    // Rule 1: clever flag -> COPY-PASTED (15) even with 0 total picks
    expect(resolveTier(clever, { totalPicks: 0, answerPicks: {} })).toBe(1);

    // Rule 2: DATASHEET (f4) picked >= 5% when totalPicks >= 30 -> COPY-PASTED (15)
    expect(
      resolveTier(bascule, { totalPicks: 100, answerPicks: { bascule: 5 } })
    ).toBe(1);

    // TEXTBOOK (f3) picked at 8% stays TEXTBOOK
    expect(
      resolveTier(cantilever, {
        totalPicks: 100,
        answerPicks: { cantilever: 8 },
      })
    ).toBe(2);
  });

  it("scores guesses and reports invalid or ambiguous outcomes", () => {
    expect(scoreGuess(PROMPT, "Extradosed")).toEqual({
      status: "scored",
      answerId: "extradosed",
      display: "Extradosed bridge",
      tier: "BARE METAL",
      tierIndex: 5,
      points: 100,
    });

    expect(scoreGuess(PROMPT, "Bascule")).toEqual({
      status: "scored",
      answerId: "bascule",
      display: "Bascule bridge",
      tier: "DATASHEET",
      tierIndex: 3,
      points: 60,
    });

    expect(scoreGuess(PROMPT, "SmartPick")).toEqual({
      status: "scored",
      answerId: "clever-pick",
      display: "SmartPick",
      tier: "COPY-PASTED",
      tierIndex: 1,
      points: 15,
    });

    expect(scoreGuess(PROMPT, "Golden Gate")).toEqual({
      status: "invalid",
    });

    expect(scoreGuess(PROMPT, "senver")).toEqual({
      status: "ambiguous",
    });
  });
});
