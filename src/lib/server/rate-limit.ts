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

interface UpstashPipelineItem {
  result?: number | string | null;
  error?: string;
}

/**
 * Distributed fixed-window rate limiter backed by Upstash Redis REST API,
 * falling back to InMemoryRateLimiter if Upstash is unreachable.
 */
export class UpstashRedisRateLimiter implements RateLimiter {
  private readonly url: string;
  private readonly token: string;
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly fallback: InMemoryRateLimiter;

  constructor(
    url: string,
    token: string,
    limit = DEFAULT_LIMIT,
    windowMs = DEFAULT_WINDOW_MS
  ) {
    this.url = url.replace(/\/+$/, "");
    this.token = token;
    this.limit = limit;
    this.windowMs = windowMs;
    this.fallback = new InMemoryRateLimiter(limit, windowMs);
  }

  async consume(key: string, nowMs = Date.now()): Promise<RateLimitResult> {
    const redisKey = `bm:rl:${key}`;

    try {
      const response = await fetch(`${this.url}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["PEXPIRE", redisKey, this.windowMs, "NX"],
          ["PTTL", redisKey],
        ]),
      });

      if (!response.ok) {
        return this.fallback.consume(key, nowMs);
      }

      const data = (await response.json()) as UpstashPipelineItem[];
      const count = Number(data[0]?.result ?? 1);
      const pttl = Number(data[2]?.result ?? this.windowMs);

      if (count > this.limit) {
        const retryAfterSec = Math.max(
          1,
          Math.ceil((pttl > 0 ? pttl : this.windowMs) / 1000)
        );
        return { allowed: false, remaining: 0, retryAfterSec };
      }

      return {
        allowed: true,
        remaining: Math.max(0, this.limit - count),
        retryAfterSec: 0,
      };
    } catch {
      return this.fallback.consume(key, nowMs);
    }
  }

  reset(key?: string): void {
    this.fallback.reset(key);
  }
}

export function createRateLimiter(
  limit = DEFAULT_LIMIT,
  windowMs = DEFAULT_WINDOW_MS
): RateLimiter {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    return new UpstashRedisRateLimiter(url, token, limit, windowMs);
  }
  return new InMemoryRateLimiter(limit, windowMs);
}

export const submitRateLimiter: RateLimiter = createRateLimiter(
  DEFAULT_LIMIT,
  DEFAULT_WINDOW_MS
);
