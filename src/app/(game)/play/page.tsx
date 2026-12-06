"use client";

import Link from "next/link";
import { PixelHeading, PixelPanel } from "@/components/ui";
import { formatDepth, zoneForDepth } from "@/lib/scoring";
import { useDescentStore } from "@/lib/stores/descent-store";

export default function PlayPlaceholderPage() {
  const depthNm = useDescentStore((s) => s.depthNm);
  const zone = zoneForDepth(depthNm);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-between px-4 py-8">
      <PixelPanel
        className="w-full"
        innerClassName="flex items-center justify-between gap-4"
      >
        <div>
          <p className="text-[10px] tracking-widest text-bm-dim uppercase">
            CURRENT ZONE
          </p>
          <PixelHeading as="h1" className="text-base text-bm-cyan sm:text-lg">
            0{zone.zone} {zone.name}
          </PixelHeading>
        </div>
        <div className="text-right">
          <p className="text-[10px] tracking-widest text-bm-dim uppercase">
            DEPTH
          </p>
          <p className="font-pixel text-base text-bm-pink sm:text-lg">
            {formatDepth(depthNm)}
          </p>
        </div>
      </PixelPanel>

      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center border border-bm-line bg-bm-panel/90 px-4 font-pixel text-xs text-bm-white uppercase transition hover:border-bm-cyan"
        >
          ← SURFACE
        </Link>
        {process.env.NODE_ENV !== "production" && (
          <Link
            href="/dev/descent"
            className="inline-flex min-h-[44px] items-center border border-bm-cyan bg-bm-panel/90 px-4 font-pixel text-xs text-bm-cyan uppercase transition hover:bg-bm-navy"
          >
            OPEN DEBUG SLIDER
          </Link>
        )}
      </div>
    </main>
  );
}
