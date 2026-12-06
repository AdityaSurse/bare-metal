"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/lib/settings/settings";
import { stopAmbientHum, unlockAudio } from "@/lib/sound";

/**
 * Top-right audio mute/unmute toggle matching Krillion's HUD corner button.
 */
export function SoundToggle() {
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hydrate = useSettingsStore((s) => s.hydrate);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const handleToggle = () => {
    unlockAudio();
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (!next) {
      stopAmbientHum();
    }
  };

  return (
    <button
      type="button"
      data-testid="hud-sound-toggle"
      aria-label={soundEnabled ? "Mute sound effects" : "Unmute sound effects"}
      aria-pressed={!soundEnabled}
      onClick={handleToggle}
      className="fixed top-3 right-3 z-50 inline-flex h-11 w-11 cursor-pointer items-center justify-center border-2 border-bm-line bg-bm-panel/90 font-mono text-xs text-bm-white shadow-[0_4px_16px_rgba(2,4,8,0.65)] transition hover:border-bm-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bm-cyan"
    >
      {soundEnabled ? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path d="M3 7H7L12 3V17L7 13H3V7Z" fill="#5ee7ff" />
          <path
            d="M14.5 6.5C15.8 7.8 15.8 12.2 14.5 13.5"
            stroke="#5ee7ff"
            strokeWidth="2"
            strokeLinecap="square"
          />
          <path
            d="M17 4.5C19 7 19 13 17 15.5"
            stroke="#ffb347"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      ) : (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path d="M3 7H7L12 3V17L7 13H3V7Z" fill="#8aa8c7" />
          <path
            d="M14.5 7.5L18.5 12.5M18.5 7.5L14.5 12.5"
            stroke="#ff5c8a"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      )}
    </button>
  );
}
