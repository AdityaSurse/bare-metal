import { ImageResponse } from "next/og";
import {
  TIER_POINTS,
  formatDepth,
  zoneForDepth,
  type TierIndex,
} from "@/lib/scoring";

export const dynamic = "force-dynamic";

const ZONE_BAND_COLORS = [
  "#9fd3ff",
  "#4a7fb8",
  "#24456e",
  "#152a47",
  "#0f1f37",
  "#0b1729",
  "#08111f",
  "#060d18",
  "#050a14",
] as const;

const TIER_FILL: Record<TierIndex, string> = {
  0: "#6b8aa8",
  1: "#d98a4a",
  2: "#3ddc84",
  3: "#ffb347",
  4: "#ff5c8a",
  5: "#5ee7ff",
};

const LAUNCH_UTC_DAY = Date.UTC(2026, 11, 5);
const MS_PER_DAY = 86_400_000;

function formatTeardownDate(n: number): string {
  const date = new Date(LAUNCH_UTC_DAY + (Math.max(1, n) - 1) * MS_PER_DAY);
  const months = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAY",
    "JUN",
    "JUL",
    "AUG",
    "SEP",
    "OCT",
    "NOV",
    "DEC",
  ];
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = months[date.getUTCMonth()] ?? "DEC";
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

function parseTierParam(raw: string | null): Array<TierIndex | null> {
  if (!raw) return [5, 3, 4, 2, 0, 4, 3];
  const tokens = raw.includes(",")
    ? raw.split(",").map((t) => t.trim())
    : Array.from(raw.trim());

  const result: Array<TierIndex | null> = [];
  for (let i = 0; i < 7; i++) {
    const token = tokens[i];
    if (!token || token === "x" || token === "-" || token === "-1") {
      result.push(null);
      continue;
    }
    const parsed = Number(token);
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 5) {
      result.push(parsed as TierIndex);
    } else {
      result.push(null);
    }
  }
  return result;
}

function parseDepthNmParam(raw: string | null): number {
  if (!raw) return 0.4;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.endsWith("um") || trimmed.endsWith("µm")) {
    const val = Number.parseFloat(trimmed);
    if (Number.isFinite(val) && val > 0) return val * 1000;
  }
  const numeric = Number.parseFloat(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) {
    return numeric;
  }
  return 0.4;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const nParam = Number.parseInt(searchParams.get("n") ?? "1", 10);
  const teardownNumber = Number.isFinite(nParam) && nParam >= 1 ? nParam : 1;
  const modeParam = searchParams.get("m") === "u" ? "u" : "d";
  const depthNmValue = parseDepthNmParam(searchParams.get("d"));
  const tiers = parseTierParam(searchParams.get("s"));

  const depthDisplay = formatDepth(depthNmValue);
  const zone = zoneForDepth(depthNmValue);
  const totalScore = tiers.reduce<number>(
    (acc, t) => acc + (t === null ? 0 : TIER_POINTS[t]),
    0
  );

  const subheader =
    modeParam === "u"
      ? `ENDLESS TEARDOWN #${teardownNumber} · SCORE ${totalScore}/700`
      : `TEARDOWN #${String(teardownNumber).padStart(3, "0")} · ${formatTeardownDate(teardownNumber)}`;

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "row",
        backgroundColor: "#050a14",
        color: "#e8f4ff",
        fontFamily: "ui-monospace, Menlo, Consolas, monospace",
        position: "relative",
      }}
    >
      {/* Left 9-zone depth spectrum strip */}
      <div
        style={{
          width: "28px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {ZONE_BAND_COLORS.map((color, idx) => (
          <div
            key={idx}
            style={{
              width: "28px",
              height: "70px",
              backgroundColor: color,
              display: "flex",
            }}
          />
        ))}
      </div>

      {/* Main card content */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px 52px 54px",
          position: "relative",
        }}
      >
        {/* Logo + Teardown Header */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: "64px",
              fontWeight: 800,
              letterSpacing: "6px",
              color: "#ffffff",
              textShadow: "-4px 0 #ff5c8a, 4px 2px #5ee7ff",
            }}
          >
            BARE METAL
          </div>
          <div
            style={{
              display: "flex",
              marginTop: "14px",
              fontSize: "22px",
              letterSpacing: "3px",
              color: "#6b8aa8",
            }}
          >
            {subheader}
          </div>
        </div>

        {/* 7 Coloured Tier Squares */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            gap: "20px",
            marginTop: "12px",
          }}
        >
          {tiers.map((tier, idx) => {
            const fill = tier !== null ? TIER_FILL[tier] : "#132238";
            const textColor = tier !== null ? "#050a14" : "#6b8aa8";
            const pts = tier !== null ? TIER_POINTS[tier] : 0;
            return (
              <div
                key={idx}
                style={{
                  width: "96px",
                  height: "96px",
                  backgroundColor: fill,
                  border: tier === null ? "3px solid #1e3a5f" : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "30px",
                  fontWeight: 800,
                  color: textColor,
                }}
              >
                {String(pts)}
              </div>
            );
          })}
        </div>

        {/* Depth + Zone + Footer */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: "8px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "18px",
              letterSpacing: "3px",
              color: "#6b8aa8",
            }}
          >
            DEPTH REACHED
          </div>
          <div
            style={{
              display: "flex",
              marginTop: "6px",
              fontSize: "74px",
              fontWeight: 800,
              letterSpacing: "2px",
              color: "#5ee7ff",
              lineHeight: 1.05,
            }}
          >
            {depthDisplay}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: "10px",
              fontSize: "24px",
              letterSpacing: "3px",
              color: "#ff5c8a",
              fontWeight: 700,
            }}
          >
            {`${zone.name.toUpperCase()} ZONE`}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: "16px",
              fontSize: "19px",
              letterSpacing: "1px",
              color: "#6b8aa8",
            }}
          >
            rarer answers sink deeper
          </div>
        </div>

        {/* Pixel Volt Mascot (bottom-right) */}
        <div
          style={{
            position: "absolute",
            right: "72px",
            bottom: "68px",
            width: "192px",
            height: "192px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Amber orbital ring */}
          <div
            style={{
              position: "absolute",
              width: "180px",
              height: "64px",
              border: "10px solid #ffb347",
              borderRadius: "9999px",
              transform: "rotate(-22deg)",
              display: "flex",
            }}
          />
          {/* Cyan pixel core */}
          <div
            style={{
              width: "112px",
              height: "112px",
              backgroundColor: "#5ee7ff",
              border: "8px solid #2fb8d6",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "18px",
              position: "relative",
            }}
          >
            {/* Eyes */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                gap: "28px",
              }}
            >
              <div
                style={{
                  width: "14px",
                  height: "20px",
                  backgroundColor: "#050a14",
                  display: "flex",
                }}
              />
              <div
                style={{
                  width: "14px",
                  height: "20px",
                  backgroundColor: "#050a14",
                  display: "flex",
                }}
              />
            </div>
            {/* Mouth */}
            <div
              style={{
                width: "26px",
                height: "10px",
                backgroundColor: "#ff5c8a",
                display: "flex",
              }}
            />
          </div>
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
    }
  );
}
