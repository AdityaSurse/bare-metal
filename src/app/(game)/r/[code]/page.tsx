import type { Metadata } from "next";
import Link from "next/link";
import { PixelHeading, PixelPanel, Volt } from "@/components/ui";
import {
  TIER_NAMES,
  TIER_POINTS,
  verdictForZone,
  type TierIndex,
} from "@/lib/scoring";
import { buildOgImagePath, decodeShareCode } from "@/lib/share/share";

const TIER_BG_CLASS: Record<TierIndex, string> = {
  0: "bg-bm-dim text-bm-bg",
  1: "bg-bm-copper text-bm-bg",
  2: "bg-bm-green text-bm-bg",
  3: "bg-bm-amber text-bm-bg",
  4: "bg-bm-pink text-bm-bg",
  5: "bg-bm-cyan text-bm-bg",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const decoded = decodeShareCode(code);

  if (!decoded) {
    return {
      title: "Bare Metal · Result not found",
    };
  }

  const label =
    decoded.mode === "daily"
      ? `Bare Metal #${String(decoded.number).padStart(3, "0")}`
      : `Bare Metal Endless #${decoded.number}`;

  const description = `${decoded.depthFormatted} · ${decoded.zone.name} zone · ${decoded.score}/700 pts`;
  const ogBase = buildOgImagePath({
    n: decoded.number,
    depthNm: decoded.depthNm,
    tiers: decoded.tiers,
  });
  const ogUrl = decoded.mode === "unlimited" ? `${ogBase}&m=u` : ogBase;

  return {
    title: `${label} · ${decoded.depthFormatted}`,
    description,
    openGraph: {
      title: `${label} · ${decoded.depthFormatted}`,
      description,
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: `${label} teardown summary card`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${label} · ${decoded.depthFormatted}`,
      description,
      images: [ogUrl],
    },
  };
}

export default async function ShareResultPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeShareCode(code);

  if (!decoded) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg items-center justify-center px-4">
        <PixelPanel className="w-full text-center">
          <PixelHeading as="h1" className="text-xl text-bm-pink">
            INVALID TEARDOWN CODE
          </PixelHeading>
          <p className="mt-2 font-mono text-xs text-bm-dim">
            That share link could not be decoded.
          </p>
          <div className="mt-5">
            <Link
              href="/play"
              className="inline-flex min-h-[44px] items-center justify-center border-2 border-bm-cyan bg-bm-panel px-6 font-pixel text-xs tracking-wider text-bm-white uppercase transition hover:bg-bm-navy"
            >
              PLAY TODAY&apos;S TEARDOWN
            </Link>
          </div>
        </PixelPanel>
      </main>
    );
  }

  const label =
    decoded.mode === "daily"
      ? `TEARDOWN #${String(decoded.number).padStart(3, "0")}`
      : `ENDLESS TEARDOWN #${decoded.number}`;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-4 py-12">
      <PixelPanel
        className="bm-panel-slide-up w-full"
        innerClassName="p-5 sm:p-7"
      >
        <div className="flex items-start justify-between gap-3 border-b border-bm-line pb-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.25em] text-bm-dim uppercase">
              {label}
            </p>
            <div className="mt-1 font-pixel text-3xl text-bm-cyan sm:text-4xl">
              {decoded.depthFormatted}
            </div>
            <p className="mt-1 font-mono text-xs font-bold tracking-[0.2em] text-bm-pink uppercase sm:text-sm">
              {decoded.zone.name.toUpperCase()} ZONE
            </p>
          </div>
          <Volt size={68} />
        </div>

        <p className="mt-4 border-l-2 border-bm-cyan bg-bm-navy/60 px-3 py-2 font-mono text-xs text-bm-white/95">
          {verdictForZone(decoded.zone.zone)}
        </p>

        <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {decoded.tiers.map((tier, idx) => {
            const pts = tier === null ? 0 : TIER_POINTS[tier];
            const title = tier === null ? "TIMEOUT" : TIER_NAMES[tier];
            return (
              <div
                key={idx}
                title={`Slot ${idx + 1}: ${title} (${pts})`}
                className={
                  tier === null
                    ? "flex aspect-square flex-col items-center justify-center border border-bm-line bg-bm-navy font-pixel text-xs text-bm-dim sm:text-base"
                    : `flex aspect-square flex-col items-center justify-center font-pixel text-xs sm:text-base ${TIER_BG_CLASS[tier]}`
                }
              >
                <span>{pts}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between font-mono text-xs text-bm-dim">
          <span>SCORE: {decoded.score} / 700</span>
          <span>SPOILER-FREE LOG</span>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/play"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center border-2 border-bm-cyan bg-bm-panel px-5 font-pixel text-xs tracking-wider text-bm-white uppercase transition hover:bg-bm-navy"
          >
            PLAY TODAY&apos;S TEARDOWN
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center border border-bm-line px-4 font-mono text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan hover:text-bm-white"
          >
            SURFACE
          </Link>
        </div>
      </PixelPanel>
    </main>
  );
}
