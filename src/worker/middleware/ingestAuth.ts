import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';
import { ApiError } from './errors';

const encoder = new TextEncoder();

// Hash both sides first so the comparison always runs over 32 bytes, whatever the input length.
export async function secretsMatch(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(given)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export function ingestAuth() {
  return createMiddleware<AppEnv>(async (c, next) => {
    const expected = c.env.INGEST_SECRET;
    if (!expected) throw new ApiError(503, 'UNAVAILABLE', 'Ingest is not configured');

    const match = /^Bearer\s+(\S+)$/i.exec(c.req.header('Authorization') ?? '');
    if (!match || !(await secretsMatch(match[1], expected))) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid ingest token');
    }
    await next();
  });
}
