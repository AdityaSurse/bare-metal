"use client";

import { create } from "zustand";

interface DescentState {
  depthNm: number;
  setDepthNm: (depthNm: number) => void;
  resetToSurface: () => void;
}

export const useDescentStore = create<DescentState>((set) => ({
  depthNm: 10000,
  setDepthNm: (depthNm) => set({ depthNm }),
  resetToSurface: () => set({ depthNm: 10000 }),
}));
