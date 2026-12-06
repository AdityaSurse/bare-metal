import { afterEach, describe, expect, it, vi } from "vitest";
import {
  InMemoryRateLimiter,
  UpstashRedisRateLimiter,
} from "@/lib/server/rate-limit";

describe("rate limiters", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("enforces limits in memory and resets windows", async () => {
    const limiter = new InMemoryRateLimiter(2, 1000);
    expect((await limiter.consume("p1", 100)).allowed).toBe(true);
    expect((await limiter.consume("p1", 200)).allowed).toBe(true);

    const blocked = await limiter.consume("p1", 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(1);

    // Next window opens after 1000ms
    expect((await limiter.consume("p1", 1200)).allowed).toBe(true);
  });

  it("uses Upstash Redis REST pipeline and falls back cleanly on network failure", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => [{ result: 1 }, { result: 1 }, { result: 60000 }],
    });
    vi.stubGlobal("fetch", fetchMock);

    const limiter = new UpstashRedisRateLimiter(
      "https://example.upstash.io",
      "secret-token",
      2,
      60_000
    );

    const first = await limiter.consume("player-1");
    expect(first).toEqual({ allowed: true, remaining: 1, retryAfterSec: 0 });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.upstash.io/pipeline",
      expect.objectContaining({ method: "POST" })
    );

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [{ result: 3 }, { result: 0 }, { result: 42000 }],
    });
    const overLimit = await limiter.consume("player-1");
    expect(overLimit).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSec: 42,
    });

    // Network error falls back cleanly without throwing
    fetchMock.mockRejectedValueOnce(new Error("Upstash unreachable"));
    const fallbackResult = await limiter.consume("player-2");
    expect(fallbackResult.allowed).toBe(true);
  });
});
