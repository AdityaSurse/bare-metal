import { describe, expect, it } from "vitest";
import { normalise } from "@/lib/scoring/normalise";

describe("normalise", () => {
  it("preserves identifier symbols +, #, and . in names", () => {
    expect(normalise("C++")).toBe("c++");
    expect(normalise("c#")).toBe("c#");
    expect(normalise(".NET")).toBe(".net");
    expect(normalise("8.3")).toBe("8.3");
  });

  it("converts superscript 2 and micro sign", () => {
    expect(normalise("I²L")).toBe("i2l");
    expect(normalise("µC/OS-II")).toBe("uc os ii");
    expect(normalise("10 μm")).toBe("10 um");
  });

  it("strips accents, collapses whitespace, and drops leading articles", () => {
    expect(normalise("  The  TTL ")).toBe("ttl");
    expect(normalise("A  CMOS")).toBe("cmos");
    expect(normalise("an FPGA")).toBe("fpga");
    expect(normalise("Bélády's MIN")).toBe("beladys min");
  });

  it("converts separators -, _, / to spaces and strips stray punctuation", () => {
    expect(normalise("emitter-coupled logic")).toBe("emitter coupled logic");
    expect(normalise("foo_bar/baz!")).toBe("foo bar baz");
    expect(normalise("TTL.")).toBe("ttl");
    expect(normalise(" + # . ")).toBe("");
  });
});
