import { describe, expect, it } from "vitest";
import { damerauLevenshtein, matchAnswer } from "@/lib/scoring/match";
import type { Prompt } from "@/lib/scoring/schema";

const SAMPLE_PROMPT: Prompt = {
  id: "test-prompt",
  text: "Name a test item",
  category: "electronics",
  zoneHint: 6,
  answers: [
    {
      id: "ttl",
      display: "TTL",
      aliases: ["transistor-transistor logic"],
      familiarity: 1,
    },
    {
      id: "cmos",
      display: "CMOS",
      aliases: ["74hc"],
      familiarity: 1,
    },
    {
      id: "verilog",
      display: "Verilog",
      aliases: ["ieee 1364"],
      familiarity: 2,
    },
    {
      id: "microkernel",
      display: "Microkernel",
      aliases: [],
      familiarity: 4,
    },
    {
      id: "bandpass",
      display: "Bandpass",
      aliases: [],
      familiarity: 2,
    },
    {
      id: "bandstop",
      display: "Bandstop",
      aliases: [],
      familiarity: 2,
    },
  ],
};

describe("damerauLevenshtein", () => {
  it("computes insertions, deletions, substitutions, and transpositions", () => {
    expect(damerauLevenshtein("", "abc")).toBe(3);
    expect(damerauLevenshtein("abc", "")).toBe(3);
    expect(damerauLevenshtein("cmos", "cmso")).toBe(1);
    expect(damerauLevenshtein("verilog", "verlog")).toBe(1);
  });
});

describe("matchAnswer", () => {
  it("matches exact display and alias inputs without typo flag", () => {
    expect(matchAnswer(SAMPLE_PROMPT, "  The TTL ")).toEqual({
      kind: "match",
      answerId: "ttl",
      viaTypo: false,
    });
    expect(matchAnswer(SAMPLE_PROMPT, "74HC")).toEqual({
      kind: "match",
      answerId: "cmos",
      viaTypo: false,
    });
    expect(
      matchAnswer(
        SAMPLE_PROMPT,
        "Transistor Coupled? No transistor-transistor logic"
      )
    ).toEqual({ kind: "none" });
    expect(matchAnswer(SAMPLE_PROMPT, "transistor coupled")).toEqual({
      kind: "none",
    });
  });

  it("allows 0 edits for <= 4 chars, 1 edit for 5-8 chars, and 2 edits for 9+ chars", () => {
    // 4-char answer: 1 edit rejected
    expect(matchAnswer(SAMPLE_PROMPT, "cmso")).toEqual({ kind: "none" });
    expect(matchAnswer(SAMPLE_PROMPT, "ttlx")).toEqual({ kind: "none" });

    // 7-char answer ("verilog"): 1 edit accepted, 2 edits rejected
    expect(matchAnswer(SAMPLE_PROMPT, "verilo")).toEqual({
      kind: "match",
      answerId: "verilog",
      viaTypo: true,
    });
    expect(matchAnswer(SAMPLE_PROMPT, "verilogx")).toEqual({
      kind: "match",
      answerId: "verilog",
      viaTypo: true,
    });
    expect(matchAnswer(SAMPLE_PROMPT, "verlo")).toEqual({ kind: "none" });

    // 11-char answer ("microkernel"): 2 edits accepted, 3 edits rejected
    expect(matchAnswer(SAMPLE_PROMPT, "mircokernl")).toEqual({
      kind: "match",
      answerId: "microkernel",
      viaTypo: true,
    });
    expect(matchAnswer(SAMPLE_PROMPT, "mikokernx")).toEqual({ kind: "none" });
  });

  it("returns ambiguous when two answers are equally close by typo", () => {
    // "bandtosp" -> 1 edit? "bandpass" vs "bandstop":
    // "bandsxop" vs "bandstop" (dist 1), wait let's construct distance 1 to both?
    // "band" + "pass" vs "band" + "stop": distance 1 from "bandsap"?? No:
    // Use a prompt with two 6-letter words 2 apart, e.g. "server" & "sender", guess "senver".
    const tiePrompt: Prompt = {
      id: "tie",
      text: "Tie prompt",
      category: "cs",
      zoneHint: 1,
      answers: [
        { id: "server", display: "Server", aliases: [], familiarity: 1 },
        { id: "sender", display: "Sender", aliases: [], familiarity: 1 },
      ],
    };

    expect(matchAnswer(tiePrompt, "senver")).toEqual({ kind: "ambiguous" });
  });

  it("returns none for empty or punctuation-only input", () => {
    expect(matchAnswer(SAMPLE_PROMPT, "   ")).toEqual({ kind: "none" });
    expect(matchAnswer(SAMPLE_PROMPT, "???")).toEqual({ kind: "none" });
  });
});
