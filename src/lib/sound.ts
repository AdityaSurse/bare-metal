"use client";

import type { TierIndex } from "@/lib/scoring";
import { useSettingsStore } from "@/lib/settings/settings";

let audioCtx: AudioContext | null = null;
let hasUserGesture = false;
let gestureListenerAttached = false;

interface AmbientState {
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  zoneIndex: number;
}

let ambient: AmbientState | null = null;

function ensureGestureListeners(): void {
  if (typeof window === "undefined" || gestureListenerAttached) return;
  gestureListenerAttached = true;

  const onGesture = () => {
    hasUserGesture = true;
    if (audioCtx && audioCtx.state === "suspended") {
      void audioCtx.resume().catch(() => {});
    }
  };

  window.addEventListener("pointerdown", onGesture, { passive: true });
  window.addEventListener("keydown", onGesture, { passive: true });
}

if (typeof window !== "undefined") {
  ensureGestureListeners();
}

export function unlockAudio(): void {
  hasUserGesture = true;
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
}

function getEffectiveGain(): number {
  const { soundEnabled, masterVolume } = useSettingsStore.getState();
  if (!soundEnabled) return 0;
  return Math.max(0, Math.min(1, masterVolume));
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  ensureGestureListeners();
  if (!hasUserGesture) return null;
  if (getEffectiveGain() <= 0) return null;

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

function playOscillator(params: {
  freqStart: number;
  freqEnd?: number;
  durationSec: number;
  type: OscillatorType;
  peakGain: number;
  delaySec?: number;
}): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const master = getEffectiveGain();
  if (master <= 0) return;

  const start = ctx.currentTime + (params.delaySec ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = params.type;
  osc.frequency.setValueAtTime(params.freqStart, start);
  if (params.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, params.freqEnd),
      start + params.durationSec
    );
  }

  const scaledPeak = Math.max(0.0002, params.peakGain * master);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(scaledPeak, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + params.durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + params.durationSec + 0.02);
}

/** Very quiet key tick on typing inside the answer bar. */
export function playKeyTick(): void {
  playOscillator({
    freqStart: 920,
    freqEnd: 640,
    durationSec: 0.025,
    type: "triangle",
    peakGain: 0.015,
  });
}

/** Descending square-wave blip when pressing SINK. */
export function playSinkPress(): void {
  playOscillator({
    freqStart: 420,
    freqEnd: 150,
    durationSec: 0.11,
    type: "square",
    peakGain: 0.05,
  });
}

/** Short buzzy sawtooth on invalid guess ("bzzt!"). */
export function playBzzt(): void {
  playOscillator({
    freqStart: 138,
    freqEnd: 92,
    durationSec: 0.13,
    type: "sawtooth",
    peakGain: 0.055,
  });
}

const TIER_REVEAL_NOTES: Record<TierIndex, number[]> = {
  0: [261.63], // C4 HELLO WORLD
  1: [329.63], // E4 COPY-PASTED
  2: [392.0], // G4 TEXTBOOK
  3: [493.88], // B4 DATASHEET
  4: [659.25], // E5 ERRATA
  5: [523.25, 659.25, 783.99], // C5-E5-G5 3-note arpeggio BARE METAL
};

/**
 * Reveal sound rising in pitch from HELLO WORLD to BARE METAL (3-note arpeggio).
 */
export function playTierReveal(tierIndex: TierIndex | null): void {
  if (tierIndex === null) {
    playOscillator({
      freqStart: 185,
      freqEnd: 110,
      durationSec: 0.16,
      type: "triangle",
      peakGain: 0.045,
    });
    return;
  }

  const notes = TIER_REVEAL_NOTES[tierIndex];
  notes.forEach((freq, idx) => {
    playOscillator({
      freqStart: freq,
      durationSec: tierIndex === 5 ? 0.14 : 0.16,
      type: "square",
      peakGain: 0.05,
      delaySec: idx * 0.075,
    });
  });
}

/** Timer warning beeps at 5, 4, 3, 2, 1 seconds remaining. */
export function playTimerBeep(secondsLeft: number): void {
  const freq = secondsLeft <= 1 ? 880 : 660;
  playOscillator({
    freqStart: freq,
    durationSec: 0.065,
    type: "square",
    peakGain: 0.04,
  });
}

/** Ascending 8-bit jingle when a teardown finishes. */
export function playResultsJingle(): void {
  const notes = [392.0, 523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    playOscillator({
      freqStart: freq,
      durationSec: idx === notes.length - 1 ? 0.28 : 0.11,
      type: "square",
      peakGain: 0.045,
      delaySec: idx * 0.09,
    });
  });
}

const ZONE_HUM_CUTOFF_HZ = [
  420, // Zone 1
  330, // Zone 2
  260, // Zone 3
  205, // Zone 4
  165, // Zone 5
  135, // Zone 6
  110, // Zone 7
  85, // Zone 8
  65, // Zone 9
] as const;

/**
 * Low-volume filtered-noise ambient hum that shifts lower and darker with depth.
 */
export function updateAmbientHum(zoneIndex: number, active: boolean): void {
  const effectiveGain = getEffectiveGain();

  if (!active || effectiveGain <= 0 || !hasUserGesture) {
    stopAmbientHum();
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const clampedIdx = Math.min(Math.max(zoneIndex, 0), 8);
  const cutoff = ZONE_HUM_CUTOFF_HZ[clampedIdx] ?? 180;
  const targetGain = 0.022 * effectiveGain;

  if (!ambient) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft brown/pink-ish noise so lowpass hum feels warm, never harsh.
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.4;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, targetGain),
      ctx.currentTime + 0.35
    );

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    ambient = { source, filter, gain, zoneIndex: clampedIdx };
    return;
  }

  ambient.zoneIndex = clampedIdx;
  ambient.filter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.25);
  ambient.gain.gain.setTargetAtTime(
    Math.max(0.0002, targetGain),
    ctx.currentTime,
    0.15
  );
}

export function stopAmbientHum(): void {
  if (!ambient) return;
  try {
    ambient.source.stop();
    ambient.source.disconnect();
    ambient.filter.disconnect();
    ambient.gain.disconnect();
  } catch {
    // Ignore already-stopped nodes.
  }
  ambient = null;
}
