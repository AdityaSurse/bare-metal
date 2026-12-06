import { describe, expect, it } from "vitest";
import { damerauLevenshtein, matchAnswer } from "@/lib/scoring/match";
import type { Prompt } from "@/lib/scoring/schema";

const BRIDGE_PROMPT: Prompt = {
  id: "bridge-type",
  text: "Name a type of bridge",
  category: "civil",
  zoneHint: 2,
  answers: [
    {
      id: "beam",
      display: "Beam bridge",
      aliases: ["beam", "girder bridge"],
      familiarity: 1,
    },
    {
      id: "truss",
      display: "Truss bridge",
      aliases: ["truss"],
      familiarity: 2,
    },
    {
      id: "cable-stayed",
      display: "Cable-stayed bridge",
      aliases: ["cable-stayed", "cable stayed"],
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
      aliases: ["bascule", "drawbridge"],
      familiarity: 4,
    },
    {
      id: "extradosed",
      display: "Extradosed bridge",
      aliases: ["extradosed"],
      familiarity: 6,
    },
  ],
};

describe("damerauLevenshtein", () => {
  it("computes insertions, deletions, substitutions, and transpositions", () => {
    expect(damerauLevenshtein("", "abc")).toBe(3);
    expect(damerauLevenshtein("abc", "")).toBe(3);
    expect(damerauLevenshtein("beam", "baem")).toBe(1);
    expect(damerauLevenshtein("bascule", "basucle")).toBe(1);
  });
});

describe("matchAnswer", () => {
  it("matches exact display and alias inputs without typo flag", () => {
    expect(matchAnswer(BRIDGE_PROMPT, "  The  Truss ")).toEqual({
      kind: "match",
      answerId: "truss",
      viaTypo: false,
    });
    expect(matchAnswer(BRIDGE_PROMPT, "cable-stayed")).toEqual({
      kind: "match",
      answerId: "cable-stayed",
      viaTypo: false,
    });
    expect(matchAnswer(BRIDGE_PROMPT, "Golden Gate")).toEqual({
      kind: "none",
    });
  });

  it("allows 0 edits for <= 4 chars, 1 edit for 5-8 chars, and 2 edits for 9+ chars", () => {
    // 4-char alias ("beam"): 1 edit rejected
    expect(matchAnswer(BRIDGE_PROMPT, "baem")).toEqual({ kind: "none" });
    expect(matchAnswer(BRIDGE_PROMPT, "beamx")).toEqual({ kind: "none" });

    // 7-char alias ("bascule"): 1 edit accepted, 2 edits rejected
    expect(matchAnswer(BRIDGE_PROMPT, "basucle")).toEqual({
      kind: "match",
      answerId: "bascule",
      viaTypo: true,
    });
    expect(matchAnswer(BRIDGE_PROMPT, "basculex")).toEqual({
      kind: "match",
      answerId: "bascule",
      viaTypo: true,
    });
    expect(matchAnswer(BRIDGE_PROMPT, "bascl")).toEqual({ kind: "none" });

    // 10-char alias ("cantilever"): 2 edits accepted, 3 edits rejected
    expect(matchAnswer(BRIDGE_PROMPT, "cnatilevr")).toEqual({
      kind: "match",
      answerId: "cantilever",
      viaTypo: true,
    });
    expect(matchAnswer(BRIDGE_PROMPT, "cantxxxver")).toEqual({ kind: "none" });
  });

  it("returns ambiguous when two answers are equally close by typo", () => {
    const tiePrompt: Prompt = {
      id: "tie",
      text: "Tie prompt",
      category: "computer",
      zoneHint: 1,
      answers: [
        { id: "server", display: "Server", aliases: [], familiarity: 1 },
        { id: "sender", display: "Sender", aliases: [], familiarity: 1 },
      ],
    };

    expect(matchAnswer(tiePrompt, "senver")).toEqual({ kind: "ambiguous" });
  });

  it("returns none for empty or punctuation-only input", () => {
    expect(matchAnswer(BRIDGE_PROMPT, "   ")).toEqual({ kind: "none" });
    expect(matchAnswer(BRIDGE_PROMPT, "???")).toEqual({ kind: "none" });
  });
});
