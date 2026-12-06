"use client";

import { create } from "zustand";

export const SETTINGS_STORAGE_KEY = "bm:settings:v1";

export interface AppSettings {
  soundEnabled: boolean;
  crtScanlines: boolean;
  reducedMotionOverride: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  crtScanlines: true,
  reducedMotionOverride: false,
};

function readSettingsFromStorage(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      soundEnabled:
        typeof parsed.soundEnabled === "boolean"
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      crtScanlines:
        typeof parsed.crtScanlines === "boolean"
          ? parsed.crtScanlines
          : DEFAULT_SETTINGS.crtScanlines,
      reducedMotionOverride:
        typeof parsed.reducedMotionOverride === "boolean"
          ? parsed.reducedMotionOverride
          : DEFAULT_SETTINGS.reducedMotionOverride,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function applySettingsToDocument(settings: AppSettings): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("no-crt", !settings.crtScanlines);
  root.classList.toggle("bm-reduced-motion", settings.reducedMotionOverride);
}

interface SettingsStoreState extends AppSettings {
  hydrated: boolean;
  hydrate: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setCrtScanlines: (enabled: boolean) => void;
  setReducedMotionOverride: (enabled: boolean) => void;
  resetSettings: () => void;
}

function persistSettings(settings: AppSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues.
  }
  applySettingsToDocument(settings);
}

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    const loaded = readSettingsFromStorage();
    applySettingsToDocument(loaded);
    set({ ...loaded, hydrated: true });
  },

  setSoundEnabled: (soundEnabled) => {
    const next: AppSettings = {
      soundEnabled,
      crtScanlines: get().crtScanlines,
      reducedMotionOverride: get().reducedMotionOverride,
    };
    persistSettings(next);
    set(next);
  },

  setCrtScanlines: (crtScanlines) => {
    const next: AppSettings = {
      soundEnabled: get().soundEnabled,
      crtScanlines,
      reducedMotionOverride: get().reducedMotionOverride,
    };
    persistSettings(next);
    set(next);
  },

  setReducedMotionOverride: (reducedMotionOverride) => {
    const next: AppSettings = {
      soundEnabled: get().soundEnabled,
      crtScanlines: get().crtScanlines,
      reducedMotionOverride,
    };
    persistSettings(next);
    set(next);
  },

  resetSettings: () => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
      } catch {
        // Ignore.
      }
    }
    applySettingsToDocument(DEFAULT_SETTINGS);
    set({ ...DEFAULT_SETTINGS, hydrated: true });
  },
}));
