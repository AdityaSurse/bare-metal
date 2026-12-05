export interface ZoneInfo {
  zone: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  name: string;
  thresholdNm: number;
  depthLabel: string;
}

export const ZONES: readonly ZoneInfo[] = [
  { zone: 1, name: "User Space", thresholdNm: 10000, depthLabel: "10 µm" },
  { zone: 2, name: "Framework & OS", thresholdNm: 1000, depthLabel: "1 µm" },
  {
    zone: 3,
    name: "Kernel & Firmware",
    thresholdNm: 250,
    depthLabel: "250 nm",
  },
  { zone: 4, name: "Assembly & ISA", thresholdNm: 90, depthLabel: "90 nm" },
  { zone: 5, name: "Microarchitecture", thresholdNm: 22, depthLabel: "22 nm" },
  { zone: 6, name: "RTL & Logic", thresholdNm: 7, depthLabel: "7 nm" },
  { zone: 7, name: "The Transistor", thresholdNm: 3, depthLabel: "3 nm" },
  { zone: 8, name: "Silicon & Doping", thresholdNm: 0.5, depthLabel: "0.5 nm" },
  { zone: 9, name: "Bare Metal", thresholdNm: 0.1, depthLabel: "0.1 nm" },
] as const;

export const MAX_SCORE = 700;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Logarithmic depth mapping from 10 µm (10,000 nm) at 0 pts to 0.1 nm at 700 pts.
 */
export function depthNm(score: number): number {
  const clamped = clamp(score, 0, MAX_SCORE);
  return 10000 * Math.pow(0.1 / 10000, clamped / MAX_SCORE);
}

/**
 * Format depth in nanometres or micrometres according to display rules.
 */
export function formatDepth(nm: number): string {
  if (nm >= 1000) {
    return `${(nm / 1000).toFixed(1)} µm`;
  }
  if (nm >= 10) {
    return `${Math.round(nm)} nm`;
  }
  return `${nm.toFixed(1)} nm`;
}

/**
 * Return the abstraction zone corresponding to a depth in nanometres.
 */
export function zoneForDepth(nm: number): ZoneInfo {
  if (nm <= 0.1 + 1e-9) return ZONES[8];
  if (nm <= 0.5) return ZONES[7];
  if (nm <= 3) return ZONES[6];
  if (nm <= 7) return ZONES[5];
  if (nm <= 22) return ZONES[4];
  if (nm <= 90) return ZONES[3];
  if (nm <= 250) return ZONES[2];
  if (nm <= 1000) return ZONES[1];
  return ZONES[0];
}
