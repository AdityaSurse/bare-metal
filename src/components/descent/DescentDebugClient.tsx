"use client";

import Link from "next/link";
import { useState } from "react";
import { PixelPanel } from "@/components/ui";
import { depthNm, formatDepth, zoneForDepth } from "@/lib/scoring";
import { ZONE_VISUALS } from "@/lib/zones";
import { Descent } from "./Descent";

export function DescentDebugClient() {
  const [score, setScore] = useState<number>(0);
  const currentDepth = depthNm(score);
  const currentZone = zoneForDepth(currentDepth);

  return (
    <div className="relative min-h-screen w-full">
      <Descent depthNm={currentDepth} />

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
        <PixelPanel
          className="pointer-events-auto w-full max-w-3xl"
          innerClassName="flex flex-col gap-3 p-3 sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] text-bm-dim uppercase">
                SCORE: <strong className="text-bm-pink">{score}</strong> / 700
                {" · "}
                DEPTH:{" "}
                <strong className="text-bm-cyan">
                  {formatDepth(currentDepth)}
                </strong>
                {" · "}
                ZONE:{" "}
                <strong className="text-bm-white">
                  0{currentZone.zone} {currentZone.name}
                </strong>
              </span>
            </div>
            <Link
              href="/"
              className="font-mono text-xs text-bm-cyan uppercase underline underline-offset-4 hover:opacity-80"
            >
              Back to /
            </Link>
          </div>

          <label className="flex items-center gap-3">
            <span className="font-pixel text-xs text-bm-dim">0</span>
            <input
              type="range"
              min={0}
              max={700}
              step={1}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              aria-label="Teardown score slider"
              className="h-2 w-full cursor-pointer accent-bm-cyan"
            />
            <span className="font-pixel text-xs text-bm-dim">700</span>
          </label>

          <div className="flex flex-wrap gap-1.5">
            {ZONE_VISUALS.map((z) => {
              const active = currentZone.zone === z.zone;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setScore(z.score)}
                  className={`cursor-pointer border px-2 py-1 font-mono text-[11px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan ${
                    active
                      ? "border-bm-cyan bg-bm-cyan font-bold text-bm-bg"
                      : "border-bm-line bg-bm-navy/80 text-bm-dim hover:border-bm-cyan/60 hover:text-bm-white"
                  }`}
                >
                  {z.id} {z.depthLabel}
                </button>
              );
            })}
          </div>
        </PixelPanel>
      </div>
    </div>
  );
}
