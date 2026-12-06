import { describe, expect, it } from "vitest";
import { normalise } from "@/lib/scoring/normalise";

describe("normalise", () => {
  it("preserves identifier symbols +, #, and . in names", () => {
    expect(normalise("C++")).toBe("c++");
    expect(normalise("c#")).toBe("c#");
    expect(normalise(".NET")).toBe(".net");
    expect(normalise("8.3")).toBe("8.3");
  });

  it("converts subscript/superscript 2 and micro sign", () => {
    expect(normalise("H₂O")).toBe("h2o");
    expect(normalise("I²L")).toBe("i2l");
    expect(normalise("10 µm")).toBe("10 um");
  });

  it("strips accents and apostrophes, collapses whitespace, and drops leading articles", () => {
    expect(normalise("Hooke's law")).toBe("hookes law");
    expect(normalise("  The  Truss ")).toBe("truss");
    expect(normalise("A  Suspension")).toBe("suspension");
    expect(normalise("an Arch")).toBe("arch");
    expect(normalise("Bélády's MIN")).toBe("beladys min");
  });

  it("converts separators -, _, / to spaces and strips stray punctuation", () => {
    expect(normalise("cable-stayed")).toBe("cable stayed");
    expect(normalise("foo_bar/baz!")).toBe("foo bar baz");
    expect(normalise("Truss.")).toBe("truss");
    expect(normalise(" + # . ")).toBe("");
  });
});
