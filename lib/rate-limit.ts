// Simple in-memory rate limiter.
// For production / serverless, replace with Redis-based solution:
// e.g. @upstash/ratelimit + @upstash/redis
//
// Warning: In-memory state is NOT shared across serverless instances.
// This is fine for development and single-server deployments.

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Cleanup stale entries every 5 minutes to prevent memory leaks.
setInterval(
  () => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (now > entry.resetAt) store.delete(key);
    }
  },
  5 * 60 * 1000
);

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

export function rateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + config.windowMs;
    store.set(key, { count: 1, resetAt });
    return { success: true, remaining: config.maxRequests - 1, resetAt };
  }

  if (entry.count >= config.maxRequests) {
    return { success: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return { success: true, remaining: config.maxRequests - entry.count, resetAt: entry.resetAt };
}

export const RATE_LIMITS = {
  AUTH_LOGIN:    { windowMs: 15 * 60 * 1000, maxRequests: 5  },  // 5 per 15min
  AUTH_REGISTER: { windowMs: 60 * 60 * 1000, maxRequests: 3  },  // 3 per hour
  API_DEFAULT:   { windowMs: 60 * 1000,       maxRequests: 60 },  // 60 per min
  UPLOAD:        { windowMs: 60 * 1000,       maxRequests: 10 },  // 10 per min
} as const;
