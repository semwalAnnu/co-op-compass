// @vitest-environment node
import type { D1Database } from '@cloudflare/workers-types';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ErrorBodySchema } from '../../shared/contract';
import { ORIGIN, createHarness } from './helpers/harness';

describe('http behaviour', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('cors', () => {
    it('answers a preflight from an allowed origin without auth', async () => {
      const res = await h.request('OPTIONS', '/v1/applications/abc', {
        headers: {
          Origin: ORIGIN,
          'Access-Control-Request-Method': 'PATCH',
          'Access-Control-Request-Headers': 'authorization,content-type',
        },
      });
      expect(res.status).toBe(204);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
      expect(res.headers.get('Access-Control-Allow-Methods')).toContain('PATCH');
      expect(res.headers.get('Access-Control-Allow-Headers')?.toLowerCase()).toContain('authorization');
    });

    it('does not echo an origin that is not allowed', async () => {
      const res = await h.request('GET', '/health', { headers: { Origin: 'https://evil.example.test' } });
      expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
    });

    it('reads allowed origins from the environment', async () => {
      h.env.ALLOWED_ORIGINS = 'https://staging.example.com';
      const res = await h.request('GET', '/health', { headers: { Origin: 'https://staging.example.com' } });
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://staging.example.com');
    });

    it('exposes the rate limit headers to the browser', async () => {
      const res = await h.request('GET', '/v1/applications', { user: 'user_a', headers: { Origin: ORIGIN } });
      const exposed = res.headers.get('Access-Control-Expose-Headers') ?? '';
      expect(exposed).toContain('RateLimit-Remaining');
      expect(exposed).toContain('Retry-After');
    });

    it('keeps cors headers on auth failures', async () => {
      const res = await h.request('GET', '/v1/applications', { headers: { Origin: ORIGIN } });
      expect(res.status).toBe(401);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    });
  });

  describe('errors', () => {
    it('returns the error shape for unknown routes', async () => {
      const res = await h.request('GET', '/v1/nope', { user: 'user_a' });
      expect(res.status).toBe(404);
      expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('NOT_FOUND');
    });

    it('hides internal failures behind a generic 500 with cors intact', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      h.env.DB = {
        prepare: () => {
          throw new Error('D1 exploded: secret details');
        },
      } as unknown as D1Database;
      const res = await h.request('GET', '/v1/applications', { user: 'user_a', headers: { Origin: ORIGIN } });
      expect(res.status).toBe(500);
      const body = ErrorBodySchema.parse(await res.json());
      expect(body.error.code).toBe('INTERNAL');
      expect(JSON.stringify(body)).not.toContain('secret');
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    });

    it('logs the stack, method and path of unhandled errors', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      h.env.DB = {
        prepare: () => {
          throw new Error('boom');
        },
      } as unknown as D1Database;
      await h.request('GET', '/v1/applications', { user: 'user_a' });
      expect(spy).toHaveBeenCalledTimes(1);
      const entry = JSON.parse(String(spy.mock.calls[0][0]));
      expect(entry).toMatchObject({ level: 'error', method: 'GET', path: '/v1/applications' });
      expect(entry.stack).toContain('Error: boom');
    });
  });

  describe('request log', () => {
    it('writes one JSON line per request without bodies or user ids', async () => {
      const lines: string[] = [];
      const logged = await createHarness({ log: (line) => lines.push(line) });
      await logged.request('POST', '/v1/applications', {
        user: 'user_a',
        body: { company: 'Acme', role: 'Dev', notes: 'my salary expectations' },
      });
      expect(lines).toHaveLength(1);
      const entry = JSON.parse(lines[0]);
      expect(entry).toMatchObject({ method: 'POST', path: '/v1/applications', status: 201 });
      expect(typeof entry.ms).toBe('number');
      expect(lines[0]).not.toContain('salary');
      expect(lines[0]).not.toContain('user_a');
    });
  });
});
