"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PixelButton, PixelPanel, Volt } from "@/components/ui";
import { getAnnouncement, getDaily } from "@/lib/api/client";
import { useDescentStore } from "@/lib/stores/descent-store";

const HOW_TO_PLAY_LINES = [
  "7 PROMPTS A DAY. SAME FOR EVERYONE.",
  "25 SECONDS TO NAME ONE THING.",
  "RARE ANSWERS SINK DEEP. OBVIOUS ONES FLOAT.",
  "THE PICK THAT FEELS CLEVER? EVERYONE COPY-PASTED IT TOO.",
  "700 POINTS REACHES BARE METAL.",
  "ONE TEARDOWN PER DAY. NO SECOND CHANCES.",
] as const;

const TRACE_X_POSITIONS = [
  40, 130, 220, 310, 400, 490, 580, 670, 760, 850, 940, 1030, 1120,
] as const;

export function TitleScreen() {
  const router = useRouter();
  const resetToSurface = useDescentStore((s) => s.resetToSurface);

  const [dailyNum, setDailyNum] = useState<number>(1);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    resetToSurface();

    let active = true;

    getDaily()
      .then((res) => {
        if (active) setDailyNum(res.dailyNumber);
      })
      .catch(() => {
        // Keep fallback #001 if offline or unmigrated.
      });

    getAnnouncement()
      .then((res) => {
        if (active && res.announcement) {
          setAnnouncement(res.announcement.message);
        }
      })
      .catch(() => {
        // Announcement is optional.
      });

    return () => {
      active = false;
    };
  }, [resetToSurface]);

  const teardownLabel = `TEARDOWN #${String(dailyNum).padStart(3, "0")}`;

  return (
    <main className="relative flex min-h-screen w-full flex-col overflow-x-hidden">
      {/* Upper Sky Hero (above PCB surface) */}
      <section
        className="bm-hero-sky relative flex min-h-[54vh] w-full flex-col items-center justify-center px-4 pt-14 pb-16 text-center"
        style={{
          background:
            "linear-gradient(to bottom, #bfe3ff 0%, #96c8f3 60%, #7fb3e6 100%)",
        }}
      >
        {/* Pixel CPU-die sun */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-6 hidden sm:block md:right-16"
        >
          <div className="relative h-24 w-24 bg-[#ffe08a]/90 p-2.5">
            <div className="h-full w-full bg-[#ffd25e]" />
            <div className="absolute -top-2.5 right-2 left-2 flex justify-between">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className="h-2.5 w-2 bg-[#ffd25e]" />
              ))}
            </div>
            <div className="absolute right-2 -bottom-2.5 left-2 flex justify-between">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className="h-2.5 w-2 bg-[#ffd25e]" />
              ))}
            </div>
          </div>
        </div>

        {/* Drifting pixel clouds */}
        <div
          aria-hidden="true"
          className="bm-cloud-drift pointer-events-none absolute top-14 left-6 opacity-85 sm:left-16"
        >
          <div className="h-3 w-14 translate-x-3 bg-white" />
          <div className="h-3 w-24 bg-white" />
        </div>
        <div
          aria-hidden="true"
          className="bm-cloud-drift pointer-events-none absolute top-10 left-[38%] hidden opacity-75 md:block"
          style={{ animationDuration: "36s" }}
        >
          <div className="h-2.5 w-10 translate-x-2 bg-white" />
          <div className="h-2.5 w-20 bg-white" />
        </div>
        <div
          aria-hidden="true"
          className="bm-cloud-drift pointer-events-none absolute right-8 bottom-14 opacity-70"
          style={{ animationDuration: "22s" }}
        >
          <div className="h-2.5 w-12 translate-x-3 bg-white" />
          <div className="h-2.5 w-20 bg-white" />
        </div>

        {/* Chromatic BARE METAL heading */}
        <h1
          className="bm-aberration-flicker relative z-10 font-pixel leading-none tracking-wider text-white uppercase select-none"
          style={{
            fontSize: "clamp(2.5rem, 12vw, 160px)",
          }}
        >
          BARE METAL
        </h1>

        <p className="relative z-10 mt-4 font-pixel text-base tracking-[0.2em] text-bm-navy uppercase sm:text-xl md:text-2xl">
          THE DAILY TEARDOWN
        </p>

        <p className="relative z-10 mt-3 font-mono text-xs tracking-wider text-[#0e1a2e] sm:text-sm md:text-base">
          7 prompts · 25 seconds each · rarer answers sink deeper
        </p>

        {/* Pixel laptop resting on the PCB surface */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[14%] z-10 hidden sm:block md:left-[24%]"
        >
          <div className="mx-auto h-14 w-24 bg-bm-navy p-1.5">
            <div className="flex h-full w-full flex-col justify-center gap-1.5 bg-bm-cyan px-2">
              <div className="h-1 w-10 bg-bm-navy" />
              <div className="h-1 w-14 bg-bm-navy" />
              <div className="h-1 w-7 bg-bm-navy" />
            </div>
          </div>
          <div className="h-1.5 w-30 bg-[#24456e]" />
        </div>
      </section>

      {/* PCB Surface Seam (green solder mask + copper edge + Volt peeking under) */}
      <div aria-hidden="true" className="relative z-20 w-full">
        <div className="h-2.5 w-full bg-bm-green/85" />
        <div className="h-1 w-full bg-bm-copper" />

        <div className="pointer-events-none absolute top-2 left-[52%] -translate-x-1/2 sm:left-[38%] md:left-[40%]">
          <Volt size={56} alt="Volt peeking beneath the PCB surface" />
        </div>
      </div>

      {/* Subsurface Dark Zone */}
      <section
        className="relative flex flex-1 flex-col items-center px-4 pt-12 pb-16"
        style={{
          background: "linear-gradient(to bottom, #0b1628 0%, #050a14 100%)",
        }}
      >
        {/* Copper / dark PCB traces running downward */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 420"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        >
          {TRACE_X_POSITIONS.map((x, idx) => {
            const bendY = 30 + (idx % 3) * 24;
            const shiftX = idx % 2 === 0 ? 28 : -28;
            return (
              <path
                key={x}
                d={`M${x} 0v${bendY}h${shiftX}v420`}
                stroke={idx % 4 === 0 ? "#d98a4a" : "#1e3a5f"}
                strokeOpacity={idx % 4 === 0 ? "0.35" : "0.75"}
                strokeWidth="3"
                fill="none"
              />
            );
          })}
        </svg>

        <div className="relative z-10 flex w-full max-w-xl flex-col items-center gap-5">
          {announcement && (
            <div className="border border-bm-cyan/50 bg-bm-panel/90 px-3.5 py-1.5 text-center font-mono text-xs tracking-wider text-bm-cyan">
              {announcement}
            </div>
          )}

          <PixelButton
            variant="primary"
            onClick={() => router.push("/play")}
            className="w-full py-4 text-base sm:text-lg"
          >
            ▼ BEGIN TEARDOWN ▼
          </PixelButton>

          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs tracking-widest text-bm-dim uppercase">
              {teardownLabel}
            </span>

            <nav
              aria-label="Game modes"
              className="flex flex-wrap items-center gap-2"
            >
              <Link
                href="/archive"
                className="inline-flex min-h-[44px] items-center border border-bm-line px-3 font-pixel text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan/60 hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
              >
                ARCHIVE ⟲
              </Link>
              <Link
                href="/packs"
                className="inline-flex min-h-[44px] items-center border border-bm-line px-3 font-pixel text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan/60 hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
              >
                THEMED PACKS
              </Link>
              <Link
                href="/unlimited"
                className="inline-flex min-h-[44px] items-center border border-bm-line px-3 font-pixel text-xs tracking-wider text-bm-dim uppercase transition hover:border-bm-cyan/60 hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
              >
                UNLIMITED ∞
              </Link>
            </nav>
          </div>

          <div className="flex w-full flex-col items-center gap-3 pt-2">
            <button
              type="button"
              aria-expanded={showRules}
              onClick={() => setShowRules((prev) => !prev)}
              className="min-h-[44px] cursor-pointer px-4 font-mono text-xs tracking-widest text-bm-dim uppercase underline underline-offset-4 transition hover:text-bm-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
            >
              {showRules ? "HIDE RULES ▲" : "HOW TO PLAY ▼"}
            </button>

            {showRules && (
              <PixelPanel
                className="w-full"
                innerClassName="flex flex-col gap-2 text-left"
              >
                {HOW_TO_PLAY_LINES.map((line) => (
                  <p
                    key={line}
                    className="font-mono text-xs leading-relaxed tracking-wider text-bm-white"
                  >
                    {line}
                  </p>
                ))}
              </PixelPanel>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
