// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { ErrorBodySchema, SyncResultSchema, type SyncCompanyJobsInput } from '../../shared/contract';
import { createHarness } from './helpers/harness';
import { ingestJob, payload } from './helpers/jobs';

const SECRET = 'test-ingest-secret';

describe('POST /internal/jobs/sync', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness();
    h.env.INGEST_SECRET = SECRET;
    h.clock.now = new Date('2026-12-01T09:00:00.000Z');
  });

  const sync = (body: unknown, secret: string | null = SECRET) =>
    h.request('POST', '/internal/jobs/sync', { body, headers: secret ? { Authorization: `Bearer ${secret}` } : {} });

  async function syncOk(body: SyncCompanyJobsInput) {
    const res = await sync(body);
    expect(res.status).toBe(200);
    return SyncResultSchema.strict().parse(await res.json());
  }

  const row = (id: string) =>
    h.raw.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as Record<string, string | number | null> | undefined;

  describe('auth', () => {
    it('rejects a request with no secret', async () => {
      const res = await sync(payload([ingestJob('1')]), null);
      expect(res.status).toBe(401);
      expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('UNAUTHORIZED');
    });

    it('rejects a wrong secret', async () => {
      const res = await sync(payload([ingestJob('1')]), 'nope');
      expect(res.status).toBe(401);
    });

    it('rejects a secret that only shares a prefix', async () => {
      const res = await sync(payload([ingestJob('1')]), `${SECRET}x`);
      expect(res.status).toBe(401);
    });

    it('refuses every call when the secret is not configured', async () => {
      delete h.env.INGEST_SECRET;
      const res = await sync(payload([ingestJob('1')]), 'undefined');
      expect(res.status).toBe(503);
      const empty = await sync(payload([ingestJob('1')]), '');
      expect(empty.status).toBe(503);
      expect(h.raw.prepare('SELECT COUNT(*) AS n FROM jobs').get()).toEqual({ n: 0 });
    });

    it('does not accept a Clerk session token', async () => {
      const res = await h.request('POST', '/internal/jobs/sync', { user: 'user_a', body: payload([]) });
      expect(res.status).toBe(401);
    });

    it('is not subject to the per-user rate limiter', async () => {
      await syncOk(payload([ingestJob('1')]));
      expect(h.kv.store.size).toBe(0);
    });
  });

  it('validates the payload', async () => {
    const res = await sync({ source: 'WORKDAY', companySlug: 'acme', company: 'Acme', jobs: [] });
    expect(res.status).toBe(400);
    expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('VALIDATION');
  });

  it('inserts new jobs with a source-scoped id', async () => {
    const result = await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    expect(result).toEqual({ inserted: 2, updated: 0, unchanged: 0, deactivated: 0 });
    expect(row('GREENHOUSE:acme:1')).toMatchObject({
      source: 'GREENHOUSE',
      company_slug: 'acme',
      company: 'Acme',
      title: 'Software Engineering Intern 1',
      level: 'INTERNSHIP',
      term: 'SUMMER_2027',
      tags: '["Python","React"]',
      active: 1,
      first_seen_at: '2026-12-01T09:00:00.000Z',
      last_seen_at: '2026-12-01T09:00:00.000Z',
    });
  });

  it('counts unchanged rows and only bumps last_seen_at', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    const hashBefore = row('GREENHOUSE:acme:1')?.content_hash;
    h.clock.now = new Date('2026-12-02T09:00:00.000Z');

    const result = await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    expect(result).toEqual({ inserted: 0, updated: 0, unchanged: 2, deactivated: 0 });
    expect(row('GREENHOUSE:acme:1')).toMatchObject({
      content_hash: hashBefore,
      first_seen_at: '2026-12-01T09:00:00.000Z',
      last_seen_at: '2026-12-02T09:00:00.000Z',
    });
  });

  it('updates rows whose content changed and keeps first_seen_at', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    h.clock.now = new Date('2026-12-02T09:00:00.000Z');

    const result = await syncOk(payload([ingestJob('1', { title: 'Backend Intern' }), ingestJob('2')]));
    expect(result).toEqual({ inserted: 0, updated: 1, unchanged: 1, deactivated: 0 });
    expect(row('GREENHOUSE:acme:1')).toMatchObject({
      title: 'Backend Intern',
      first_seen_at: '2026-12-01T09:00:00.000Z',
      last_seen_at: '2026-12-02T09:00:00.000Z',
    });
  });

  it('deactivates jobs missing from the payload for that company only', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    await syncOk(payload([ingestJob('9')], { companySlug: 'other', company: 'Other' }));

    const result = await syncOk(payload([ingestJob('1')]));
    expect(result).toEqual({ inserted: 0, updated: 0, unchanged: 1, deactivated: 1 });
    expect(row('GREENHOUSE:acme:2')?.active).toBe(0);
    expect(row('GREENHOUSE:other:9')?.active).toBe(1);
  });

  it('deactivates everything for a company when the payload is empty', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    const result = await syncOk(payload([]));
    expect(result.deactivated).toBe(2);
    const again = await syncOk(payload([]));
    expect(again.deactivated).toBe(0);
  });

  it('reactivates a job that comes back unchanged', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    await syncOk(payload([ingestJob('1')]));
    const result = await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    expect(result).toEqual({ inserted: 0, updated: 0, unchanged: 2, deactivated: 0 });
    expect(row('GREENHOUSE:acme:2')?.active).toBe(1);
  });

  it('keeps the same external id from different sources apart', async () => {
    await syncOk(payload([ingestJob('1')]));
    const result = await syncOk(payload([ingestJob('1')], { source: 'LEVER' }));
    expect(result.inserted).toBe(1);
    expect(row('GREENHOUSE:acme:1')?.active).toBe(1);
    expect(row('LEVER:acme:1')?.active).toBe(1);
  });

  it('ignores duplicate external ids within one payload', async () => {
    const result = await syncOk(payload([ingestJob('1'), ingestJob('1', { title: 'Dup Intern' })]));
    expect(result.inserted).toBe(1);
  });

  it('purges rows that have been inactive for more than 30 days', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    h.clock.now = new Date('2026-12-02T09:00:00.000Z');
    await syncOk(payload([ingestJob('1')]));

    h.clock.now = new Date('2026-12-31T09:00:00.000Z');
    await syncOk(payload([ingestJob('1')]));
    expect(row('GREENHOUSE:acme:2')).toBeDefined();

    h.clock.now = new Date('2027-01-02T09:00:00.000Z');
    await syncOk(payload([ingestJob('1')]));
    expect(row('GREENHOUSE:acme:2')).toBeUndefined();
    expect(row('GREENHOUSE:acme:1')).toBeDefined();
  });

  it('records the sync in job_sources', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    h.clock.now = new Date('2026-12-02T09:00:00.000Z');
    await syncOk(payload([ingestJob('1')], { company: 'Acme Inc' }));
    expect(h.raw.prepare('SELECT * FROM job_sources').all()).toEqual([
      {
        source: 'GREENHOUSE',
        slug: 'acme',
        company: 'Acme Inc',
        last_synced_at: '2026-12-02T09:00:00.000Z',
        job_count: 1,
        last_error: null,
      },
    ]);
  });

  it('handles a full 500-job payload in a handful of statements', async () => {
    const jobs = Array.from({ length: 500 }, (_, i) => ingestJob(String(i)));
    expect(await syncOk(payload(jobs))).toMatchObject({ inserted: 500 });

    let prepared = 0;
    const prepare = h.env.DB.prepare.bind(h.env.DB);
    h.env.DB.prepare = ((sql: string) => {
      prepared++;
      return prepare(sql);
    }) as typeof h.env.DB.prepare;

    h.clock.now = new Date('2026-12-02T09:00:00.000Z');
    const changed = jobs.map((j, i) => (i < 100 ? { ...j, title: `${j.title} (updated)` } : j));
    expect(await syncOk(payload(changed))).toEqual({ inserted: 0, updated: 100, unchanged: 400, deactivated: 0 });
    expect(prepared).toBeLessThanOrEqual(12);
  });

  it('skips deactivation and purge when the payload was truncated', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    await syncOk({ ...payload([ingestJob('3')]), truncated: true } as SyncCompanyJobsInput);
    const states = h.raw.prepare('SELECT id, active FROM jobs ORDER BY id').all();
    expect(states).toEqual([
      { id: 'GREENHOUSE:acme:1', active: 1 },
      { id: 'GREENHOUSE:acme:2', active: 1 },
      { id: 'GREENHOUSE:acme:3', active: 1 },
    ]);
  });

  it('rejects a non-boolean truncated flag', async () => {
    const res = await sync({ ...payload([]), truncated: 'yes' });
    expect(res.status).toBe(400);
  });

  it('only touches last_seen_at for unchanged rows that are already active', async () => {
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    await syncOk(payload([ingestJob('1')]));

    const statements: string[] = [];
    const prepare = h.env.DB.prepare.bind(h.env.DB);
    h.env.DB.prepare = ((sql: string) => {
      statements.push(sql.replace(/\s+/g, ' '));
      return prepare(sql);
    }) as typeof h.env.DB.prepare;

    h.clock.now = new Date('2026-12-02T09:00:00.000Z');
    await syncOk(payload([ingestJob('1'), ingestJob('2')]));
    const updates = statements.filter((sql) => /^UPDATE jobs SET last_seen_at/.test(sql));
    expect(updates).toEqual([
      expect.stringMatching(/^UPDATE jobs SET last_seen_at = \? WHERE id IN \(\?\)$/),
      expect.stringMatching(/^UPDATE jobs SET last_seen_at = \?, active = 1 WHERE id IN \(\?\)$/),
    ]);
    expect(row('GREENHOUSE:acme:2')).toMatchObject({ active: 1, last_seen_at: '2026-12-02T09:00:00.000Z' });
  });

  it('clears a recorded error on a successful sync', async () => {
    await h.request('POST', '/internal/jobs/source-error', {
      body: { source: 'GREENHOUSE', companySlug: 'acme', company: 'Acme', error: 'HTTP 502' },
      headers: { Authorization: `Bearer ${SECRET}` },
    });
    await syncOk(payload([ingestJob('1')]));
    expect(h.raw.prepare('SELECT last_error FROM job_sources').get()).toEqual({ last_error: null });
  });
});

describe('other /internal routes', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  const auth = { Authorization: `Bearer ${SECRET}` };

  beforeEach(async () => {
    h = await createHarness();
    h.env.INGEST_SECRET = SECRET;
    h.clock.now = new Date('2026-12-01T09:00:00.000Z');
  });

  const seed = (body: SyncCompanyJobsInput) => h.request('POST', '/internal/jobs/sync', { body, headers: auth });

  it('requires the ingest secret on every internal path', async () => {
    for (const path of ['/internal/jobs/prune', '/internal/jobs/source-error', '/internal/anything']) {
      const res = await h.request('POST', path, { body: {} });
      expect(res.status).toBe(401);
    }
  });

  describe('POST /internal/jobs/prune', () => {
    const prune = () => h.request('POST', '/internal/jobs/prune', { headers: auth });
    const ids = () =>
      h.raw.prepare('SELECT id, active FROM jobs ORDER BY id').all() as { id: string; active: number }[];

    it('deactivates jobs not seen for more than 3 days across all companies', async () => {
      await seed(payload([ingestJob('old')], { companySlug: 'gone' }));
      h.clock.now = new Date('2026-12-03T09:00:00.000Z');
      await seed(payload([ingestJob('fresh')]));

      h.clock.now = new Date('2026-12-04T09:00:01.000Z');
      const res = await prune();
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ deactivated: 1, purged: 0 });
      expect(ids()).toEqual([
        { id: 'GREENHOUSE:acme:fresh', active: 1 },
        { id: 'GREENHOUSE:gone:old', active: 0 },
      ]);
    });

    it('purges inactive jobs not seen for more than 30 days', async () => {
      await seed(payload([ingestJob('old')], { companySlug: 'gone' }));
      h.clock.now = new Date('2026-12-05T09:00:00.000Z');
      expect(await (await prune()).json()).toEqual({ deactivated: 1, purged: 0 });

      h.clock.now = new Date('2026-12-31T09:00:01.000Z');
      expect(await (await prune()).json()).toEqual({ deactivated: 0, purged: 1 });
      expect(ids()).toEqual([]);
    });
  });

  describe('POST /internal/jobs/source-error', () => {
    const report = (body: unknown) =>
      h.request('POST', '/internal/jobs/source-error', { body, headers: auth });

    it('records the error for a source that has never synced', async () => {
      const res = await report({ source: 'LEVER', companySlug: 'acme', company: 'Acme', error: 'HTTP 404' });
      expect(res.status).toBe(204);
      expect(h.raw.prepare('SELECT * FROM job_sources').all()).toEqual([
        { source: 'LEVER', slug: 'acme', company: 'Acme', last_synced_at: null, job_count: 0, last_error: 'HTTP 404' },
      ]);
    });

    it('keeps the last sync time and job count of a known source', async () => {
      await seed(payload([ingestJob('1')]));
      await report({ source: 'GREENHOUSE', companySlug: 'acme', company: 'Acme', error: 'fetch failed' });
      expect(h.raw.prepare('SELECT * FROM job_sources').get()).toMatchObject({
        last_synced_at: '2026-12-01T09:00:00.000Z',
        job_count: 1,
        last_error: 'fetch failed',
      });
    });

    it('validates the body', async () => {
      const res = await report({ source: 'GREENHOUSE', companySlug: 'acme', company: 'Acme' });
      expect(res.status).toBe(400);
    });
  });
});
