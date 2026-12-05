import { describe, expect, it } from "vitest";
import { depthNm, formatDepth, zoneForDepth } from "@/lib/scoring/depth";

describe("depth", () => {
  it("maps 0 points to 10 µm and 700 points to 0.1 nm", () => {
    expect(depthNm(0)).toBe(10000);
    expect(formatDepth(depthNm(0))).toBe("10.0 µm");

    expect(depthNm(700)).toBeCloseTo(0.1, 10);
    expect(formatDepth(depthNm(700))).toBe("0.1 nm");
  });

  it("clamps scores outside 0..700 and decreases monotonically", () => {
    expect(depthNm(-50)).toBe(10000);
    expect(depthNm(900)).toBeCloseTo(0.1, 10);

    let prev = depthNm(0);
    for (let score = 25; score <= 700; score += 25) {
      const current = depthNm(score);
      expect(current).toBeLessThan(prev);
      prev = current;
    }
  });

  it("formats µm, whole nm, and decimal nm properly", () => {
    expect(formatDepth(1930)).toBe("1.9 µm");
    expect(formatDepth(1000)).toBe("1.0 µm");
    expect(formatDepth(250)).toBe("250 nm");
    expect(formatDepth(10)).toBe("10 nm");
    expect(formatDepth(9.94)).toBe("9.9 nm");
    expect(formatDepth(0.4)).toBe("0.4 nm");
  });

  it("maps every zone boundary cleanly", () => {
    expect(zoneForDepth(10000).zone).toBe(1);
    expect(zoneForDepth(1000).zone).toBe(2);
    expect(zoneForDepth(250).zone).toBe(3);
    expect(zoneForDepth(90).zone).toBe(4);
    expect(zoneForDepth(22).zone).toBe(5);
    expect(zoneForDepth(7).zone).toBe(6);
    expect(zoneForDepth(3).zone).toBe(7);
    expect(zoneForDepth(0.5).zone).toBe(8);
    expect(zoneForDepth(0.4).name).toBe("Silicon & Doping");
    expect(zoneForDepth(0.1).zone).toBe(9);
    expect(zoneForDepth(0.1).name).toBe("Bare Metal");
  });
});
