import { describe, expect, it } from "vitest";
import type { RunSummary } from "@/lib/api/types";
import {
  buildOgImagePath,
  buildShareText,
  decodeShareCode,
  encodeShareCode,
} from "@/lib/share/share";

const SAMPLE_SUMMARY: RunSummary = {
  dailyNumber: 4,
  score: 410,
  depthNm: 0.4,
  depthFormatted: "0.4 nm",
  zone: {
    zone: 8,
    name: "Silicon & Doping",
    thresholdNm: 0.5,
    depthLabel: "0.5 nm",
  },
  guesses: [
    {
      slot: 0,
      promptId: "p0",
      promptText: "Name a bridge",
      display: "Beam",
      tierIndex: 0,
      tierName: "HELLO WORLD",
      points: 10,
      timedOut: false,
    },
    {
      slot: 1,
      promptId: "p1",
      promptText: "Name a gear",
      display: "Hypoid",
      tierIndex: 1,
      tierName: "COPY-PASTED",
      points: 15,
      timedOut: false,
    },
    {
      slot: 2,
      promptId: "p2",
      promptText: "Name a cycle",
      display: "Brayton",
      tierIndex: 2,
      tierName: "TEXTBOOK",
      points: 30,
      timedOut: false,
    },
    {
      slot: 3,
      promptId: "p3",
      promptText: "Name a gate",
      display: "XOR",
      tierIndex: 3,
      tierName: "DATASHEET",
      points: 60,
      timedOut: false,
    },
    {
      slot: 4,
      promptId: "p4",
      promptText: "Name an alloy",
      display: "Inconel",
      tierIndex: 4,
      tierName: "ERRATA",
      points: 85,
      timedOut: false,
    },
    {
      slot: 5,
      promptId: "p5",
      promptText: "Name a weld",
      display: "Friction stir",
      tierIndex: 5,
      tierName: "BARE METAL",
      points: 100,
      timedOut: false,
    },
    {
      slot: 6,
      promptId: "p6",
      promptText: "Name a pump",
      display: null,
      tierIndex: null,
      tierName: null,
      points: 0,
      timedOut: true,
    },
  ],
  bestAnswer: {
    slot: 5,
    promptId: "p5",
    display: "Friction stir",
    tierIndex: 5,
    tierName: "BARE METAL",
    points: 100,
  },
};

describe("share helpers", () => {
  it("formats share text in exact spoiler-free format", () => {
    const text = buildShareText(
      SAMPLE_SUMMARY,
      "https://baremetal.game",
      "daily"
    );

    expect(text).toBe(
      [
        "BARE METAL #004 ▼ 0.4 nm",
        "⬜🟦🟩🟧🟥💎⬛",
        "Silicon & Doping zone",
        "https://baremetal.game/r/d4-410-012345x",
      ].join("\n")
    );

    // Must never contain any answer text
    expect(text).not.toContain("Friction stir");
    expect(text).not.toContain("Inconel");
  });

  it("round-trips share codes and builds /api/og paths", () => {
    const code = encodeShareCode(SAMPLE_SUMMARY, "daily");
    expect(code).toBe("d4-410-012345x");

    const decoded = decodeShareCode(code);
    expect(decoded).not.toBeNull();
    expect(decoded?.mode).toBe("daily");
    expect(decoded?.number).toBe(4);
    expect(decoded?.score).toBe(410);
    expect(decoded?.tiers).toEqual([0, 1, 2, 3, 4, 5, null]);

    const og = buildOgImagePath({
      n: decoded!.number,
      depthNm: decoded!.depthNm,
      tiers: decoded!.tiers,
    });
    expect(og).toContain("/api/og?n=4");
    expect(og).toContain("s=0%2C1%2C2%2C3%2C4%2C5%2Cx");
  });
});
