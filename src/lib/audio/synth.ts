"use client";

import type { TierIndex } from "@/lib/scoring";
import { useSettingsStore } from "@/lib/settings/settings";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!useSettingsStore.getState().soundEnabled) return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = "square",
  gainPeak = 0.045,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

const TIER_FREQUENCIES: Record<TierIndex, number[]> = {
  0: [240],
  1: [330, 294],
  2: [392, 494],
  3: [440, 587],
  4: [523, 659, 784],
  5: [523, 659, 784, 1046],
};

export function playBzzt(): void {
  playTone(130, 0.09, "sawtooth", 0.05, 0);
  playTone(110, 0.09, "sawtooth", 0.04, 0.07);
}

export function playTierReveal(tierIndex: TierIndex | null): void {
  if (tierIndex === null) {
    playTone(165, 0.14, "triangle", 0.04, 0);
    return;
  }
  const notes = TIER_FREQUENCIES[tierIndex];
  notes.forEach((freq, i) => {
    playTone(freq, 0.12, "square", 0.04, i * 0.065);
  });
}
