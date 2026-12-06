"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { PixelButton, PixelHeading, PixelPanel } from "@/components/ui";
import { resetPlayerProfile } from "@/lib/player/profile";
import { useSettingsStore } from "@/lib/settings/settings";
import { GAME_STORAGE_KEY, useGameStore } from "@/store/game";

type DrawerView = "menu" | "settings" | "rules";

const NAV_LINKS = [
  { href: "/play", label: "Daily teardown" },
  { href: "/unlimited", label: "Unlimited" },
  { href: "/archive", label: "Archive" },
  { href: "/packs", label: "Themed packs" },
  { href: "/me", label: "My teardowns" },
] as const;

const HOW_TO_PLAY_LINES = [
  "7 prompts a day, 25 seconds each.",
  "Type ONE real engineering answer before the ring runs out.",
  "Common answers stay shallow. Rare, accurate answers sink deeper down the silicon stack.",
  "Watch out for Copy-Pasted traps that feel clever but everyone guesses.",
  "Reach 700 points to hit Bare Metal (0.1 nm).",
] as const;

/**
 * Fixed top-left hamburger navigation drawer with Daily, Unlimited, Archive,
 * Themed Packs, My Teardowns, Settings, and How To Play.
 */
export function HamburgerMenu() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<DrawerView>("menu");
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const masterVolume = useSettingsStore((s) => s.masterVolume);
  const crtScanlines = useSettingsStore((s) => s.crtScanlines);
  const reducedMotionOverride = useSettingsStore(
    (s) => s.reducedMotionOverride
  );
  const hydrate = useSettingsStore((s) => s.hydrate);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);
  const setMasterVolume = useSettingsStore((s) => s.setMasterVolume);
  const setCrtScanlines = useSettingsStore((s) => s.setCrtScanlines);
  const setReducedMotionOverride = useSettingsStore(
    (s) => s.setReducedMotionOverride
  );
  const resetSettings = useSettingsStore((s) => s.resetSettings);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    setOpen(false);
    setView("menu");
    setConfirmReset(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        setConfirmReset(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const handleConfirmResetData = () => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(GAME_STORAGE_KEY);
      } catch {
        // Ignore.
      }
    }
    resetPlayerProfile();
    resetSettings();
    useGameStore.getState().reset();
    setConfirmReset(false);
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 2500);
  };

  return (
    <>
      <button
        type="button"
        data-testid="hamburger-button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        onClick={() => {
          setView("menu");
          setConfirmReset(false);
          setOpen(true);
        }}
        className="fixed top-3 left-3 z-50 inline-flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-1.5 border-2 border-bm-line bg-bm-panel/90 text-bm-white shadow-[0_4px_16px_rgba(2,4,8,0.65)] transition hover:border-bm-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
      >
        <span className="h-[2px] w-5 bg-bm-cyan" />
        <span className="h-[2px] w-5 bg-bm-white" />
        <span className="h-[2px] w-5 bg-bm-pink" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 flex bg-bm-bg/80 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xs flex-col overflow-y-auto border-r-2 border-bm-line bg-bm-panel p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-bm-line pb-4">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="font-pixel text-base tracking-wider text-bm-cyan uppercase"
              >
                BARE METAL
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-bm-line font-mono text-sm text-bm-dim hover:border-bm-cyan hover:text-bm-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
              >
                ✕
              </button>
            </div>

            {view === "menu" && (
              <nav
                aria-label="Primary sections"
                className="mt-5 flex flex-1 flex-col gap-2"
              >
                {NAV_LINKS.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={clsx(
                        "flex min-h-[44px] items-center justify-between border px-3.5 py-2 font-pixel text-xs tracking-wider uppercase transition",
                        active
                          ? "border-bm-cyan bg-bm-navy text-bm-cyan"
                          : "border-bm-line bg-bm-bg/50 text-bm-white hover:border-bm-cyan/70"
                      )}
                    >
                      <span>{item.label}</span>
                      <span aria-hidden="true" className="text-bm-dim">
                        →
                      </span>
                    </Link>
                  );
                })}

                <div className="my-2 border-t border-bm-line/60" />

                <button
                  type="button"
                  data-testid="menu-settings-button"
                  onClick={() => {
                    setConfirmReset(false);
                    setView("settings");
                  }}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between border border-bm-line bg-bm-bg/50 px-3.5 py-2 font-mono text-xs tracking-wider text-bm-white uppercase transition hover:border-bm-cyan/70"
                >
                  <span>Settings</span>
                  <span className="text-bm-dim">⚙</span>
                </button>

                <button
                  type="button"
                  data-testid="menu-howto-button"
                  onClick={() => setView("rules")}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between border border-bm-line bg-bm-bg/50 px-3.5 py-2 font-mono text-xs tracking-wider text-bm-white uppercase transition hover:border-bm-cyan/70"
                >
                  <span>How to play</span>
                  <span className="text-bm-dim">?</span>
                </button>
              </nav>
            )}

            {view === "settings" && (
              <div className="mt-5 flex flex-1 flex-col gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    setView("menu");
                  }}
                  className="cursor-pointer self-start font-mono text-xs tracking-wider text-bm-dim uppercase hover:text-bm-cyan"
                >
                  ← Back to menu
                </button>

                <PixelHeading as="h2" className="text-base text-bm-cyan">
                  SETTINGS
                </PixelHeading>

                <div className="space-y-3">
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between border border-bm-line bg-bm-bg/50 px-3 py-2 font-mono text-xs text-bm-white">
                    <span>Sound effects</span>
                    <input
                      type="checkbox"
                      checked={soundEnabled}
                      onChange={(e) => setSoundEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#5ee7ff]"
                    />
                  </label>

                  <label className="flex min-h-[44px] flex-col gap-1.5 border border-bm-line bg-bm-bg/50 px-3 py-2 font-mono text-xs text-bm-white">
                    <div className="flex items-center justify-between">
                      <span>Master volume</span>
                      <span className="text-bm-cyan tabular-nums">
                        {Math.round(masterVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(masterVolume * 100)}
                      aria-label="Master volume"
                      onChange={(e) =>
                        setMasterVolume(Number(e.target.value) / 100)
                      }
                      className="w-full accent-[#5ee7ff]"
                    />
                  </label>

                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between border border-bm-line bg-bm-bg/50 px-3 py-2 font-mono text-xs text-bm-white">
                    <span>CRT scanlines</span>
                    <input
                      type="checkbox"
                      checked={crtScanlines}
                      onChange={(e) => setCrtScanlines(e.target.checked)}
                      className="h-4 w-4 accent-[#5ee7ff]"
                    />
                  </label>

                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between border border-bm-line bg-bm-bg/50 px-3 py-2 font-mono text-xs text-bm-white">
                    <span>Reduced motion</span>
                    <input
                      type="checkbox"
                      checked={reducedMotionOverride}
                      onChange={(e) =>
                        setReducedMotionOverride(e.target.checked)
                      }
                      className="h-4 w-4 accent-[#5ee7ff]"
                    />
                  </label>
                </div>

                <div className="mt-2 border-t border-bm-line pt-4">
                  {!confirmReset ? (
                    <PixelButton
                      variant="ghost"
                      data-testid="reset-local-data-button"
                      onClick={() => setConfirmReset(true)}
                      className="w-full border-bm-pink/60 text-bm-pink hover:border-bm-pink hover:text-bm-pink"
                    >
                      RESET LOCAL DATA
                    </PixelButton>
                  ) : (
                    <PixelPanel
                      className="bg-bm-pink"
                      innerClassName="p-3 flex flex-col gap-2"
                    >
                      <p className="font-mono text-xs text-bm-white">
                        Erase local streaks, progress, and settings?
                      </p>
                      <div className="flex gap-2">
                        <PixelButton
                          variant="danger"
                          data-testid="confirm-reset-button"
                          onClick={handleConfirmResetData}
                          className="flex-1 px-3 py-2 text-xs"
                        >
                          CONFIRM
                        </PixelButton>
                        <PixelButton
                          variant="ghost"
                          onClick={() => setConfirmReset(false)}
                          className="flex-1 px-3 py-2 text-xs"
                        >
                          CANCEL
                        </PixelButton>
                      </div>
                    </PixelPanel>
                  )}

                  {resetNotice && (
                    <p
                      role="status"
                      className="mt-2 text-center font-mono text-xs text-bm-green"
                    >
                      Local data cleared.
                    </p>
                  )}
                </div>
              </div>
            )}

            {view === "rules" && (
              <div className="mt-5 flex flex-1 flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setView("menu")}
                  className="cursor-pointer self-start font-mono text-xs tracking-wider text-bm-dim uppercase hover:text-bm-cyan"
                >
                  ← Back to menu
                </button>

                <PixelHeading as="h2" className="text-base text-bm-cyan">
                  HOW TO PLAY
                </PixelHeading>

                <div className="space-y-2.5 border border-bm-line bg-bm-bg/60 p-3">
                  {HOW_TO_PLAY_LINES.map((line) => (
                    <p
                      key={line}
                      className="font-mono text-xs leading-relaxed text-bm-white/90"
                    >
                      • {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
