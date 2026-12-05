// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { ErrorBodySchema, JobsResponseSchema, type SyncCompanyJobsInput } from '../../shared/contract';
import { createHarness } from './helpers/harness';
import { ingestJob, payload } from './helpers/jobs';

const SECRET = 'test-ingest-secret';
const JobsStrict = JobsResponseSchema.strict();

describe('jobs', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness();
    h.env.INGEST_SECRET = SECRET;
    h.clock.now = new Date('2026-12-01T09:00:00.000Z');
  });

  async function seed(body: SyncCompanyJobsInput) {
    const res = await h.request('POST', '/internal/jobs/sync', {
      body,
      headers: { Authorization: `Bearer ${SECRET}` },
    });
    expect(res.status).toBe(200);
  }

  async function list(user: string, query = '') {
    const res = await h.request('GET', `/v1/jobs${query}`, { user });
    expect(res.status).toBe(200);
    return JobsStrict.parse(await res.json());
  }

  describe('GET /v1/jobs', () => {
    it('requires a session', async () => {
      const res = await h.request('GET', '/v1/jobs');
      expect(res.status).toBe(401);
    });

    it('returns an empty list and no refresh time before any sync', async () => {
      expect(await list('user_a')).toEqual({ jobs: [], refreshedAt: null });
    });

    it('maps rows to the Job contract', async () => {
      await seed(payload([ingestJob('1', { workMode: 'HYBRID' })]));
      const { jobs, refreshedAt } = await list('user_a');
      expect(refreshedAt).toBe('2026-12-01T09:00:00.000Z');
      expect(jobs).toEqual([
        {
          id: 'GREENHOUSE:acme:1',
          source: 'GREENHOUSE',
          companySlug: 'acme',
          company: 'Acme',
          title: 'Software Engineering Intern 1',
          url: 'https://boards.example.com/jobs/1',
          location: 'Toronto, ON',
          country: 'CA',
          workMode: 'HYBRID',
          level: 'INTERNSHIP',
          term: 'SUMMER_2027',
          tags: ['Python', 'React'],
          postedAt: '2026-11-01T00:00:00.000Z',
          firstSeenAt: '2026-12-01T09:00:00.000Z',
          lastSeenAt: '2026-12-01T09:00:00.000Z',
        },
      ]);
    });

    it('orders newest first with undated postings last', async () => {
      await seed(
        payload([
          ingestJob('old', { postedAt: '2026-10-01T00:00:00.000Z' }),
          ingestJob('none', { postedAt: null }),
          ingestJob('new', { postedAt: '2026-11-20T00:00:00.000Z' }),
        ]),
      );
      const { jobs } = await list('user_a');
      expect(jobs.map((j) => j.id)).toEqual(['GREENHOUSE:acme:new', 'GREENHOUSE:acme:old', 'GREENHOUSE:acme:none']);
    });

    it('reports the latest sync time across sources', async () => {
      await seed(payload([ingestJob('1')]));
      h.clock.now = new Date('2026-12-01T10:00:00.000Z');
      await seed(payload([ingestJob('2')], { companySlug: 'other' }));
      expect((await list('user_a')).refreshedAt).toBe('2026-12-01T10:00:00.000Z');
    });

    it('leaves out inactive jobs', async () => {
      await seed(payload([ingestJob('1'), ingestJob('2')]));
      await seed(payload([ingestJob('1')]));
      expect((await list('user_a')).jobs.map((j) => j.id)).toEqual(['GREENHOUSE:acme:1']);
    });

    it('filters by level and country', async () => {
      await seed(
        payload([
          ingestJob('ca-intern'),
          ingestJob('us-intern', { country: 'US', location: 'Seattle, WA' }),
          ingestJob('ca-coop', { level: 'COOP' }),
          ingestJob('ca-grad', { level: 'NEW_GRAD' }),
        ]),
      );
      const ids = async (q: string) => (await list('user_a', q)).jobs.map((j) => j.id.split(':')[2]).sort();
      expect(await ids('?level=COOP')).toEqual(['ca-coop']);
      expect(await ids('?country=US')).toEqual(['us-intern']);
      expect(await ids('?country=ca&level=INTERNSHIP')).toEqual(['ca-intern']);
      expect(await ids('?level=&country=')).toHaveLength(4);
    });

    it('leaves out jobs not seen in the last 7 days even if still active', async () => {
      await seed(payload([ingestJob('1')]));
      h.clock.now = new Date('2026-12-08T09:00:00.000Z');
      expect((await list('user_a')).jobs).toHaveLength(1);
      h.clock.now = new Date('2026-12-08T09:00:01.000Z');
      expect((await list('user_a')).jobs).toHaveLength(0);
    });

    it('rejects an unknown level', async () => {
      const res = await h.request('GET', '/v1/jobs?level=SENIOR', { user: 'user_a' });
      expect(res.status).toBe(400);
      expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('VALIDATION');
    });
  });

  describe('dismissals', () => {
    beforeEach(async () => {
      await seed(payload([ingestJob('1'), ingestJob('2')]));
    });

    const path = (id: string) => `/v1/jobs/${encodeURIComponent(id)}/dismiss`;

    it('hides a dismissed job from that user only', async () => {
      const res = await h.request('POST', path('GREENHOUSE:acme:1'), { user: 'user_a' });
      expect(res.status).toBe(204);
      expect((await list('user_a')).jobs.map((j) => j.id)).toEqual(['GREENHOUSE:acme:2']);
      expect((await list('user_b')).jobs).toHaveLength(2);
    });

    it('is idempotent in both directions', async () => {
      expect((await h.request('POST', path('GREENHOUSE:acme:1'), { user: 'user_a' })).status).toBe(204);
      expect((await h.request('POST', path('GREENHOUSE:acme:1'), { user: 'user_a' })).status).toBe(204);
      expect((await h.request('DELETE', path('GREENHOUSE:acme:1'), { user: 'user_a' })).status).toBe(204);
      expect((await h.request('DELETE', path('GREENHOUSE:acme:1'), { user: 'user_a' })).status).toBe(204);
      expect((await list('user_a')).jobs).toHaveLength(2);
    });

    it('does not let one user undo another user dismissal', async () => {
      await h.request('POST', path('GREENHOUSE:acme:1'), { user: 'user_a' });
      await h.request('DELETE', path('GREENHOUSE:acme:1'), { user: 'user_b' });
      expect((await list('user_a')).jobs).toHaveLength(1);
    });

    it('decodes a URL-encoded id for both dismiss and undo', async () => {
      const encoded = '/v1/jobs/GREENHOUSE%3Aacme%3A2/dismiss';
      expect((await h.request('POST', encoded, { user: 'user_a' })).status).toBe(204);
      expect(h.raw.prepare('SELECT job_id FROM job_dismissals').all()).toEqual([{ job_id: 'GREENHOUSE:acme:2' }]);
      expect((await list('user_a')).jobs.map((j) => j.id)).toEqual(['GREENHOUSE:acme:1']);

      expect((await h.request('DELETE', encoded, { user: 'user_a' })).status).toBe(204);
      expect(h.raw.prepare('SELECT job_id FROM job_dismissals').all()).toEqual([]);
    });

    it('accepts an unencoded id too', async () => {
      const res = await h.request('POST', '/v1/jobs/GREENHOUSE:acme:2/dismiss', { user: 'user_a' });
      expect(res.status).toBe(204);
      expect((await list('user_a')).jobs.map((j) => j.id)).toEqual(['GREENHOUSE:acme:1']);
    });

    it('returns 404 when dismissing an unknown job', async () => {
      const res = await h.request('POST', path('GREENHOUSE:acme:404'), { user: 'user_a' });
      expect(res.status).toBe(404);
      expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('NOT_FOUND');
    });

    it('drops dismissals when the job is purged', async () => {
      await h.request('POST', path('GREENHOUSE:acme:2'), { user: 'user_a' });
      await seed(payload([ingestJob('1')]));
      h.clock.now = new Date('2027-01-15T09:00:00.000Z');
      await seed(payload([ingestJob('1')]));
      expect(h.raw.prepare('SELECT COUNT(*) AS n FROM job_dismissals').get()).toEqual({ n: 0 });
    });
  });
});
