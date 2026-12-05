// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { ErrorBodySchema } from '../../shared/contract';
import { ORIGIN, createHarness } from './helpers/harness';

describe('rate limiting', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness({ limits: { general: 3, extract: 2 } });
    h.clock.now = new Date('2026-12-03T12:00:10.000Z');
  });

  const list = (user = 'user_a') => h.request('GET', '/v1/applications', { user, headers: { Origin: ORIGIN } });

  it('reports the limit and what is left', async () => {
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.headers.get('RateLimit-Limit')).toBe('3');
    expect(res.headers.get('RateLimit-Remaining')).toBe('2');
  });

  it('returns 429 with Retry-After once the window is used up', async () => {
    for (let i = 0; i < 3; i++) expect((await list()).status).toBe(200);
    const res = await list();
    expect(res.status).toBe(429);
    expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('RATE_LIMITED');
    expect(res.headers.get('RateLimit-Remaining')).toBe('0');
    expect(res.headers.get('Retry-After')).toBe('50');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  });

  it('counts writes as well as reads', async () => {
    for (let i = 0; i < 3; i++) {
      const res = await h.request('POST', '/v1/applications', { user: 'user_a', body: { company: 'A', role: 'B' } });
      expect(res.status).toBe(201);
    }
    expect((await list()).status).toBe(429);
  });

  it('keeps a separate budget per user', async () => {
    for (let i = 0; i < 4; i++) await list('user_a');
    expect((await list('user_b')).status).toBe(200);
  });

  it('starts a fresh budget in the next window', async () => {
    for (let i = 0; i < 4; i++) await list();
    h.clock.now = new Date('2026-12-03T12:01:00.000Z');
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.headers.get('RateLimit-Remaining')).toBe('2');
  });

  it('uses the tighter extract budget for /v1/extract', async () => {
    const extract = () => h.request('POST', '/v1/extract', { user: 'user_a', body: { urls: [] } });
    expect((await extract()).headers.get('RateLimit-Limit')).toBe('2');
    await extract();
    expect((await extract()).status).toBe(429);
    expect((await list()).status).toBe(200);
  });

  it('does not count unauthenticated requests against anyone', async () => {
    for (let i = 0; i < 5; i++) await h.request('GET', '/v1/applications');
    expect(h.kv.store.size).toBe(0);
  });

  it('does not rate limit the health check', async () => {
    for (let i = 0; i < 5; i++) expect((await h.request('GET', '/health')).status).toBe(200);
  });
});

describe('rate limiting when KV misbehaves', () => {
  it('lets the request through when the counter cannot be read', async () => {
    const h = await createHarness({ limits: { general: 1, extract: 1 } });
    h.kv.get = (async () => {
      throw new Error('KV GET failed: 503');
    }) as typeof h.kv.get;
    for (let i = 0; i < 3; i++) {
      expect((await h.request('GET', '/v1/applications', { user: 'user_a' })).status).toBe(200);
    }
  });

  it('lets the request through when the counter cannot be written', async () => {
    const h = await createHarness();
    h.kv.put = (async () => {
      throw new Error('KV PUT failed: 429 Too Many Requests');
    }) as typeof h.kv.put;
    const res = await h.request('GET', '/v1/applications', { user: 'user_a' });
    expect(res.status).toBe(200);
  });
});
