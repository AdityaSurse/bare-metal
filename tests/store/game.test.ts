import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicPrompt, RunSummary } from "@/lib/api/types";

const MOCK_PROMPTS: PublicPrompt[] = Array.from({ length: 7 }, (_, slot) => ({
  slot,
  id: `prompt-${slot}`,
  text: `Prompt ${slot + 1}`,
  category: "civil",
}));

const MOCK_SUMMARY: RunSummary = {
  dailyNumber: 1,
  score: 420,
  depthNm: 10,
  depthFormatted: "10 nm",
  zone: {
    zone: 5,
    name: "Microarchitecture",
    thresholdNm: 22,
    depthLabel: "22 nm",
  },
  guesses: MOCK_PROMPTS.map((p, slot) => ({
    slot,
    promptId: p.id,
    promptText: p.text,
    display: "Bascule bridge",
    tierIndex: 3,
    tierName: "DATASHEET",
    points: 60,
    timedOut: false,
  })),
  bestAnswer: {
    slot: 0,
    promptId: "prompt-0",
    display: "Bascule bridge",
    tierIndex: 3,
    tierName: "DATASHEET",
    points: 60,
  },
};

const apiMocks = vi.hoisted(() => ({
  getDaily: vi.fn(),
  startDaily: vi.fn(),
  submitDaily: vi.fn(),
  finishDaily: vi.fn(),
  getUnlimited: vi.fn(),
  submitUnlimited: vi.fn(),
}));

vi.mock("@/lib/api/client", () => {
  class MockApiClientError extends Error {
    readonly status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }
  return {
    ApiClientError: MockApiClientError,
    ...apiMocks,
  };
});

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
}

describe("game state machine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const storage = createMemoryStorage();
    vi.stubGlobal("window", {
      localStorage: storage,
      crypto: {
        randomUUID: () => "11111111-1111-4111-8111-111111111111",
      },
    });
  });

  afterEach(async () => {
    const { useGameStore } = await import("@/store/game");
    useGameStore.getState().reset();
    vi.unstubAllGlobals();
  });

  it("walks the full 7-prompt happy path from idle to results", async () => {
    const { useGameStore } = await import("@/store/game");

    apiMocks.getDaily.mockResolvedValue({
      dailyNumber: 1,
      prompts: MOCK_PROMPTS,
    });
    apiMocks.startDaily.mockResolvedValue({
      alreadyPlayed: false,
      runId: "run-1",
      dailyNumber: 1,
      score: 0,
      nextSlot: 0,
      guesses: [],
    });
    apiMocks.submitDaily.mockImplementation(async ({ slot }) => ({
      status: "scored",
      display: "Bascule bridge",
      tierIndex: 3,
      tierName: "DATASHEET",
      points: 60,
      runScore: (slot + 1) * 60,
      depthNm: 1000 / (slot + 1),
      zone: {
        zone: 4,
        name: "Assembly & ISA",
        thresholdNm: 90,
        depthLabel: "90 nm",
      },
      pickRatePct: 3.4,
    }));
    apiMocks.finishDaily.mockResolvedValue(MOCK_SUMMARY);

    await useGameStore.getState().start("daily", "1");
    expect(useGameStore.getState().phase).toBe("intro");

    useGameStore.getState().beginPrompt();
    expect(useGameStore.getState().phase).toBe("prompt");

    for (let slot = 0; slot < 7; slot++) {
      expect(useGameStore.getState().slot).toBe(slot);
      await useGameStore.getState().submit("Bascule");
      expect(useGameStore.getState().phase).toBe("reveal");
      expect(useGameStore.getState().lastReveal?.display).toBe(
        "Bascule bridge"
      );
      await useGameStore.getState().next();
    }

    expect(useGameStore.getState().phase).toBe("results");
    expect(useGameStore.getState().summary?.score).toBe(420);
  });

  it("stays in prompt on invalid and ambiguous guesses while timer runs", async () => {
    const { useGameStore } = await import("@/store/game");

    apiMocks.getDaily.mockResolvedValue({
      dailyNumber: 1,
      prompts: MOCK_PROMPTS,
    });
    apiMocks.startDaily.mockResolvedValue({
      alreadyPlayed: false,
      runId: "run-1",
      dailyNumber: 1,
      score: 0,
      nextSlot: 0,
      guesses: [],
    });
    apiMocks.submitDaily
      .mockResolvedValueOnce({ status: "invalid" })
      .mockResolvedValueOnce({ status: "ambiguous" });

    await useGameStore.getState().start("daily", "1");
    useGameStore.getState().beginPrompt();
    useGameStore.getState().tick(4000);
    expect(useGameStore.getState().timeLeftMs).toBe(21_000);

    await useGameStore.getState().submit("Golden Gate");
    expect(useGameStore.getState().phase).toBe("prompt");
    expect(useGameStore.getState().feedback?.kind).toBe("invalid");
    expect(useGameStore.getState().feedback?.message).toBe(
      "bzzt! not on the datasheet"
    );

    await useGameStore.getState().submit("senver");
    expect(useGameStore.getState().phase).toBe("prompt");
    expect(useGameStore.getState().feedback?.kind).toBe("ambiguous");
    expect(useGameStore.getState().feedback?.message).toBe("be more specific");
    expect(useGameStore.getState().timeLeftMs).toBe(21_000);
  });

  it("handles timeout path and ignores double-submit while submitting", async () => {
    const { useGameStore } = await import("@/store/game");

    apiMocks.getDaily.mockResolvedValue({
      dailyNumber: 1,
      prompts: MOCK_PROMPTS,
    });
    apiMocks.startDaily.mockResolvedValue({
      alreadyPlayed: false,
      runId: "run-1",
      dailyNumber: 1,
      score: 0,
      nextSlot: 0,
      guesses: [],
    });

    let resolveSubmit!: (value: unknown) => void;
    apiMocks.submitDaily.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        })
    );

    await useGameStore.getState().start("daily", "1");
    useGameStore.getState().beginPrompt();

    const firstCall = useGameStore.getState().submit("Bascule");
    expect(useGameStore.getState().phase).toBe("submitting");

    // Second submit while submitting must be ignored
    await useGameStore.getState().submit("Arch");
    expect(apiMocks.submitDaily).toHaveBeenCalledTimes(1);

    resolveSubmit({
      status: "scored",
      display: "Bascule bridge",
      tierIndex: 3,
      tierName: "DATASHEET",
      points: 60,
      runScore: 60,
      depthNm: 3700,
      zone: {
        zone: 1,
        name: "User Space",
        thresholdNm: 10000,
        depthLabel: "10 µm",
      },
    });
    await firstCall;
    expect(useGameStore.getState().phase).toBe("reveal");

    // Next slot -> timeout with empty string
    await useGameStore.getState().next();
    expect(useGameStore.getState().phase).toBe("prompt");

    apiMocks.submitDaily.mockResolvedValueOnce({
      status: "timeout",
      display: null,
      tierIndex: null,
      tierName: null,
      points: 0,
      runScore: 60,
      depthNm: 3700,
      zone: {
        zone: 1,
        name: "User Space",
        thresholdNm: 10000,
        depthLabel: "10 µm",
      },
    });

    await useGameStore.getState().timeout("");
    expect(apiMocks.submitDaily).toHaveBeenLastCalledWith({
      playerId: "11111111-1111-4111-8111-111111111111",
      slot: 1,
      guess: "",
      clientElapsedMs: 26_500,
    });
    expect(useGameStore.getState().phase).toBe("reveal");
    expect(useGameStore.getState().lastReveal?.status).toBe("timeout");
    expect(useGameStore.getState().lastReveal?.points).toBe(0);
  });

  it("resumes mid-run with persisted remaining time and handles alreadyPlayed", async () => {
    const { GAME_STORAGE_KEY, useGameStore } = await import("@/store/game");

    window.localStorage.setItem(
      GAME_STORAGE_KEY,
      JSON.stringify({
        dailyNumber: 1,
        slot: 2,
        guesses: [],
        score: 90,
        timeLeftMs: 13_450,
      })
    );

    apiMocks.getDaily.mockResolvedValue({
      dailyNumber: 1,
      prompts: MOCK_PROMPTS,
    });
    apiMocks.startDaily.mockResolvedValueOnce({
      alreadyPlayed: false,
      runId: "run-1",
      dailyNumber: 1,
      score: 90,
      nextSlot: 2,
      guesses: [MOCK_SUMMARY.guesses[0], MOCK_SUMMARY.guesses[1]],
    });

    await useGameStore.getState().start("daily", "1");
    expect(useGameStore.getState().phase).toBe("prompt");
    expect(useGameStore.getState().slot).toBe(2);
    expect(useGameStore.getState().timeLeftMs).toBe(13_450);

    // Reset and test alreadyPlayed
    useGameStore.getState().reset();
    apiMocks.startDaily.mockResolvedValueOnce({
      alreadyPlayed: true,
      summary: MOCK_SUMMARY,
    });

    await useGameStore.getState().start("daily", "1");
    expect(useGameStore.getState().phase).toBe("alreadyPlayed");
    expect(useGameStore.getState().summary?.score).toBe(420);
  });

  it("pauses timer on submit network error and allows up to 3 retries", async () => {
    const { useGameStore } = await import("@/store/game");

    apiMocks.getDaily.mockResolvedValue({
      dailyNumber: 1,
      prompts: MOCK_PROMPTS,
    });
    apiMocks.startDaily.mockResolvedValue({
      alreadyPlayed: false,
      runId: "run-1",
      dailyNumber: 1,
      score: 0,
      nextSlot: 0,
      guesses: [],
    });
    apiMocks.submitDaily
      .mockRejectedValueOnce(new Error("Network down"))
      .mockResolvedValueOnce({
        status: "scored",
        display: "Beam bridge",
        tierIndex: 0,
        tierName: "HELLO WORLD",
        points: 10,
        runScore: 10,
        depthNm: 8000,
        zone: {
          zone: 1,
          name: "User Space",
          thresholdNm: 10000,
          depthLabel: "10 µm",
        },
      });

    await useGameStore.getState().start("daily", "1");
    useGameStore.getState().beginPrompt();
    useGameStore.getState().tick(5000);

    await useGameStore.getState().submit("Beam");
    expect(useGameStore.getState().phase).toBe("error");
    expect(useGameStore.getState().retryCount).toBe(1);

    // Timer does not tick while in error
    useGameStore.getState().tick(5000);
    expect(useGameStore.getState().timeLeftMs).toBe(20_000);

    await useGameStore.getState().retrySubmit();
    expect(useGameStore.getState().phase).toBe("reveal");
    expect(useGameStore.getState().score).toBe(10);
  });
});
