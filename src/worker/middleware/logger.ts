import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';

// Deliberately minimal: no bodies, query strings or user ids end up in logs.
export function requestLog(write: (line: string) => void) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const started = Date.now();
    await next();
    write(
      JSON.stringify({
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        ms: Date.now() - started,
      }),
    );
  });
}
