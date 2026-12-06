import type { RunSummary } from "@/lib/api/types";
import {
  TIER_POINTS,
  depthNm,
  formatDepth,
  zoneForDepth,
  type TierIndex,
  type ZoneInfo,
} from "@/lib/scoring";

export const SHARE_SQUARE_FOR_TIER: Record<TierIndex, string> = {
  0: "⬜", // HELLO WORLD
  1: "🟦", // COPY-PASTED
  2: "🟩", // TEXTBOOK
  3: "🟧", // DATASHEET
  4: "🟥", // ERRATA
  5: "💎", // BARE METAL
};

export const SHARE_SQUARE_TIMEOUT = "⬛";

export interface DecodedShareCode {
  mode: "daily" | "unlimited";
  number: number;
  score: number;
  tiers: Array<TierIndex | null>;
  depthNm: number;
  depthFormatted: string;
  zone: ZoneInfo;
}

/**
 * Build a spoiler-free share code containing only mode, day/seed, total score, and 7 tier indices.
 */
export function encodeShareCode(
  summary: Pick<RunSummary, "dailyNumber" | "seed" | "score" | "guesses">,
  mode: "daily" | "unlimited" = "daily"
): string {
  const prefix = mode === "daily" ? "d" : "u";
  const num =
    mode === "daily" ? (summary.dailyNumber ?? 1) : (summary.seed ?? 1);
  const clampedScore = Math.max(0, Math.min(700, Math.round(summary.score)));

  const tierSlots = Array.from({ length: 7 }, (_, idx) => {
    const item = summary.guesses.find((g) => g.slot === idx);
    return item && item.tierIndex !== null ? String(item.tierIndex) : "x";
  }).join("");

  return `${prefix}${num}-${clampedScore}-${tierSlots}`;
}

/**
 * Parse a /r/[code] slug back into spoiler-free run metadata.
 */
export function decodeShareCode(code: string): DecodedShareCode | null {
  const match = /^(d|u)(\d+)-(\d{1,3})-([0-5x]{7})$/.exec(code.trim());
  if (!match) return null;

  const mode = match[1] === "d" ? "daily" : "unlimited";
  const number = Number(match[2]);
  const score = Number(match[3]);
  if (!Number.isFinite(number) || number < 1) return null;
  if (!Number.isFinite(score) || score < 0 || score > 700) return null;

  const tiers: Array<TierIndex | null> = Array.from(match[4], (ch) =>
    ch === "x" ? null : (Number(ch) as TierIndex)
  );

  const nm = depthNm(score);
  return {
    mode,
    number,
    score,
    tiers,
    depthNm: nm,
    depthFormatted: formatDepth(nm),
    zone: zoneForDepth(nm),
  };
}

export function pointsForTier(tierIndex: TierIndex | null): number {
  return tierIndex === null ? 0 : TIER_POINTS[tierIndex];
}

/**
 * Format exact share text without any answer spoilers:
 *
 * BARE METAL #NNN ▼ 0.4 nm
 * ⬜🟦🟩🟧🟥💎⬛
 * Silicon & Doping zone
 * <site url>
 */
export function buildShareText(
  summary: RunSummary,
  siteUrl: string,
  mode: "daily" | "unlimited" = "daily"
): string {
  const header =
    mode === "daily"
      ? `BARE METAL #${String(summary.dailyNumber ?? 1).padStart(3, "0")} ▼ ${summary.depthFormatted}`
      : `BARE METAL ENDLESS #${summary.seed ?? 1} ▼ ${summary.depthFormatted}`;

  const squares = Array.from({ length: 7 }, (_, idx) => {
    const item = summary.guesses.find((g) => g.slot === idx);
    if (!item || item.tierIndex === null) {
      return SHARE_SQUARE_TIMEOUT;
    }
    return SHARE_SQUARE_FOR_TIER[item.tierIndex];
  }).join("");

  const zoneLine = `${summary.zone.name} zone`;
  const cleanOrigin = siteUrl.replace(/\/+$/, "");
  const code = encodeShareCode(summary, mode);
  const urlLine = `${cleanOrigin}/r/${code}`;

  return [header, squares, zoneLine, urlLine].join("\n");
}

/**
 * Build the /api/og query URL from a RunSummary or decoded share code.
 */
export function buildOgImagePath(params: {
  n: number;
  depthNm: number;
  tiers: ReadonlyArray<TierIndex | null>;
}): string {
  const s = params.tiers
    .slice(0, 7)
    .map((t) => (t === null ? "x" : String(t)))
    .join(",");

  const search = new URLSearchParams({
    n: String(params.n),
    d: params.depthNm.toFixed(2).replace(/\.00$/, ""),
    s,
  });

  return `/api/og?${search.toString()}`;
}
