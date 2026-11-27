import type { NextFunction, Request, Response } from 'express';

interface BucketEntry {
  timestamps: number[];
}

export class SlidingWindowLimiter {
  private readonly buckets = new Map<string, BucketEntry>();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs: number, maxRequests: number) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    setInterval(() => this.cleanup(), Math.max(windowMs, 30_000)).unref();
  }

  public check(key: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    let entry = this.buckets.get(key);
    if (!entry) {
      entry = { timestamps: [] };
      this.buckets.set(key, entry);
    }
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);
    if (entry.timestamps.length >= this.maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }
    entry.timestamps.push(now);
    return { allowed: true, retryAfterSec: 0 };
  }

  private cleanup(): void {
    const cutoff = Date.now() - this.windowMs;
    for (const [key, entry] of this.buckets.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => t > cutoff);
      if (entry.timestamps.length === 0) {
        this.buckets.delete(key);
      }
    }
  }
}

export function createRateLimitMiddleware(
  limiter: SlidingWindowLimiter,
  keyFn: (req: Request) => string,
  message = 'Too many requests. Please slow down and try again shortly.'
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = keyFn(req);
    const result = limiter.check(key);
    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSec));
      res.status(429).json({ error: message, retryAfterSec: result.retryAfterSec });
      return;
    }
    next();
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export const authRateLimiter = new SlidingWindowLimiter(60_000, 25);
export const apiWriteRateLimiter = new SlidingWindowLimiter(60_000, 90);
export const chatWsLimiter = new SlidingWindowLimiter(5_000, 5);
export const reactionWsLimiter = new SlidingWindowLimiter(5_000, 8);
export const controlWsLimiter = new SlidingWindowLimiter(5_000, 20);
