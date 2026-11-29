import type { MiddlewareHandler } from 'hono';
import { jsonErrorResponse } from '../lib/http';

export interface RateWindow {
  readonly count: number;
  readonly resetAtMs: number;
}

export class SlidingWindowRateLimiter {
  private readonly windows = new Map<string, RateWindow>();
  private readonly limit: number;
  private readonly windowMs: number;

  public constructor(limit = 30, windowMs = 60_000) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  public check(key: string, nowMs = Date.now()): { allowed: boolean; retryAfterSec: number } {
    this.pruneExpired(nowMs);
    const entry = this.windows.get(key);
    if (entry === undefined || nowMs >= entry.resetAtMs) {
      this.windows.set(key, { count: 1, resetAtMs: nowMs + this.windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }
    if (entry.count >= this.limit) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAtMs - nowMs) / 1000));
      return { allowed: false, retryAfterSec };
    }
    this.windows.set(key, { count: entry.count + 1, resetAtMs: entry.resetAtMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  private pruneExpired(nowMs: number): void {
    if (this.windows.size < 200) return;
    for (const [k, v] of this.windows.entries()) {
      if (nowMs >= v.resetAtMs) this.windows.delete(k);
    }
  }
}

export function clientKeyFromRequest(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip');
  if (cfIp !== null && cfIp.trim().length > 0) return cfIp.trim();
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded !== null && forwarded.trim().length > 0) {
    const comma = forwarded.indexOf(',');
    return (comma >= 0 ? forwarded.slice(0, comma) : forwarded).trim();
  }
  return 'local';
}

export function createRateLimitMiddleware(limiter: SlidingWindowRateLimiter): MiddlewareHandler {
  return async (c, next) => {
    const decision = limiter.check(clientKeyFromRequest(c.req.raw));
    if (!decision.allowed) {
      const res = jsonErrorResponse(429, 'RATE_LIMITED', 'Too many requests; retry shortly');
      res.headers.set('retry-after', String(decision.retryAfterSec));
      return res;
    }
    await next();
    return undefined;
  };
}
