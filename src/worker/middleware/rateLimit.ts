import { createMiddleware } from 'hono/factory';
import type { Context } from 'hono';
import type { AppEnv } from '../env';
import { errorJson } from './errors';

export interface RateLimitRule {
  scope: string;
  limit: number;
}

const WINDOW_SECONDS = 60;
// KV will not accept a TTL under 60s; two windows leaves room for clock skew between colos.
const KEY_TTL_SECONDS = WINDOW_SECONDS * 2;

// Hono throws when there is no execution context, e.g. under app.request() in tests.
function executionContext(c: Context) {
  try {
    return c.executionCtx;
  } catch {
    return null;
  }
}

// Fixed-window counter in KV. Must run after auth so the key is the verified user.
export function rateLimit(ruleFor: (path: string) => RateLimitRule) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const { scope, limit } = ruleFor(c.req.path);
    const nowSeconds = Math.floor(c.get('now')().getTime() / 1000);
    const window = Math.floor(nowSeconds / WINDOW_SECONDS);
    const retryAfter = (window + 1) * WINDOW_SECONDS - nowSeconds;

    const rateLimitKey = `ratelimit:${c.get('userId')}:${scope}:${window}`;
    // Fail open: a KV hiccup should never take the API down.
    let count = 0;
    try {
      const current = await c.env.RATE_LIMIT.get(rateLimitKey);
      count = current ? parseInt(current, 10) || 0 : 0;
    } catch {
      count = 0;
    }

    c.header('RateLimit-Limit', String(limit));
    c.header('RateLimit-Reset', String(retryAfter));

    if (count >= limit) {
      c.header('RateLimit-Remaining', '0');
      c.header('Retry-After', String(retryAfter));
      return errorJson(c, 429, 'RATE_LIMITED', 'Too many requests. Try again shortly.');
    }

    const write = c.env.RATE_LIMIT.put(rateLimitKey, String(count + 1), { expirationTtl: KEY_TTL_SECONDS }).catch(
      () => {},
    );
    const ctx = executionContext(c);
    if (ctx) ctx.waitUntil(write);
    else await write;

    c.header('RateLimit-Remaining', String(limit - count - 1));
    await next();
  });
}
