export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export interface RateLimiter {
  consume(key: string, nowMs?: number): Promise<RateLimitResult>;
  reset(key?: string): void;
}

const DEFAULT_LIMIT = 30;
const DEFAULT_WINDOW_MS = 60_000;

export class InMemoryRateLimiter implements RateLimiter {
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(limit = DEFAULT_LIMIT, windowMs = DEFAULT_WINDOW_MS) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  async consume(key: string, nowMs = Date.now()): Promise<RateLimitResult> {
    const cutoff = nowMs - this.windowMs;
    const timestamps = (this.buckets.get(key) ?? []).filter(
      (ts) => ts > cutoff
    );

    if (timestamps.length >= this.limit) {
      this.buckets.set(key, timestamps);
      const oldest = timestamps[0] ?? nowMs;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldest + this.windowMs - nowMs) / 1000)
      );
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    timestamps.push(nowMs);
    this.buckets.set(key, timestamps);

    return {
      allowed: true,
      remaining: this.limit - timestamps.length,
      retryAfterSec: 0,
    };
  }

  reset(key?: string): void {
    if (key) {
      this.buckets.delete(key);
    } else {
      this.buckets.clear();
    }
  }
}

export const submitRateLimiter: RateLimiter = new InMemoryRateLimiter(
  30,
  60_000
);
