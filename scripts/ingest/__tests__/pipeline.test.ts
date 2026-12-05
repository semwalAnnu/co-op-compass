// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SyncCompanyJobsSchema } from '../../../src/shared/contract';
import { runIngest, type Company, type IngestDeps } from '../pipeline';

const fixture = (name: string) => readFileSync(resolve(__dirname, 'fixtures', name), 'utf8');

const COMPANIES: Company[] = [
  { source: 'GREENHOUSE', slug: 'stripe', company: 'Stripe' },
  { source: 'LEVER', slug: 'palantir', company: 'Palantir' },
  { source: 'ASHBY', slug: 'ramp', company: 'Ramp' },
];

const ENV = { WORKER_URL: 'http://worker.test', INGEST_SECRET: 's3cret' };

interface Posted {
  url: string;
  auth: string | null;
  body: unknown;
}

function boardResponse(url: string): Response {
  if (url.includes('greenhouse.io')) return new Response(fixture('greenhouse.json'));
  if (url.includes('lever.co')) return new Response(fixture('lever.json'));
  if (url.includes('ashbyhq.com')) return new Response(fixture('ashby.json'));
  return new Response('missing', { status: 404 });
}

function setup(options: { companies?: Company[]; env?: Record<string, string | undefined>; board?: (url: string) => Response } = {}) {
  const posted: Posted[] = [];
  const internal: Posted[] = [];
  const boardCalls: string[] = [];
  const lines: string[] = [];
  const fetchImpl = async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith('http://worker.test')) {
      const headers = new Headers(init?.headers);
      const call = { url, auth: headers.get('Authorization'), body: init?.body ? JSON.parse(String(init.body)) : null };
      if (url.endsWith('/internal/jobs/sync')) {
        posted.push(call);
        return Response.json({ inserted: 2, updated: 0, unchanged: 0, deactivated: 0 });
      }
      internal.push(call);
      if (url.endsWith('/internal/jobs/prune')) return Response.json({ deactivated: 1, purged: 0 });
      return new Response(null, { status: 204 });
    }
    boardCalls.push(url);
    return (options.board ?? boardResponse)(url);
  };
  const deps: IngestDeps = {
    fetch: fetchImpl as typeof fetch,
    env: options.env ?? ENV,
    companies: options.companies ?? COMPANIES,
    log: (line) => lines.push(line),
    sleep: async () => {},
  };
  return { deps, posted, internal, boardCalls, lines, output: () => lines.join('\n') };
}

describe('runIngest', () => {
  it('posts each company to the worker with the ingest secret', async () => {
    const t = setup();
    const code = await runIngest([], t.deps);
    expect(code).toBe(0);
    expect(t.posted).toHaveLength(3);
    for (const post of t.posted) {
      expect(post.url).toBe('http://worker.test/internal/jobs/sync');
      expect(post.auth).toBe('Bearer s3cret');
      SyncCompanyJobsSchema.parse(post.body);
    }
    const stripe = t.posted.find((p) => (p.body as { companySlug: string }).companySlug === 'stripe');
    expect(stripe?.body).toMatchObject({ source: 'GREENHOUSE', company: 'Stripe' });
    expect((stripe?.body as { jobs: unknown[] }).jobs).toHaveLength(2);
    expect(t.output()).toMatch(/stripe/);
    expect(t.output()).toMatch(/inserted/i);
  });

  it('does not post anything on a dry run and works without worker settings', async () => {
    const t = setup({ env: {} });
    const code = await runIngest(['--dry-run'], t.deps);
    expect(code).toBe(0);
    expect(t.posted).toHaveLength(0);
    expect(t.output()).toContain('Data Analyst, Intern');
  });

  it('prints at most three sample jobs on a dry run', async () => {
    const t = setup();
    await runIngest(['--dry-run'], t.deps);
    expect(t.output().match(/"externalId"/g)).toHaveLength(3);
  });

  it('limits the run to --only slugs', async () => {
    const t = setup();
    await runIngest(['--only=ramp,palantir'], t.deps);
    expect(t.posted.map((p) => (p.body as { companySlug: string }).companySlug).sort()).toEqual(['palantir', 'ramp']);
    expect(t.boardCalls.some((u) => u.includes('greenhouse'))).toBe(false);
  });

  it('refuses a real run without WORKER_URL or INGEST_SECRET', async () => {
    const t = setup({ env: { WORKER_URL: 'http://worker.test' } });
    expect(await runIngest([], t.deps)).toBe(1);
    expect(t.boardCalls).toHaveLength(0);
  });

  it('retries a failed board once, then isolates the failure', async () => {
    const t = setup({
      board: (url) => (url.includes('lever.co') ? new Response('down', { status: 502 }) : boardResponse(url)),
    });
    const code = await runIngest([], t.deps);
    expect(code).toBe(1);
    expect(t.boardCalls.filter((u) => u.includes('lever.co'))).toHaveLength(2);
    expect(t.posted.map((p) => (p.body as { companySlug: string }).companySlug).sort()).toEqual(['ramp', 'stripe']);
    expect(t.output()).toMatch(/palantir.*502/);
  });

  it('does not retry a board that does not exist', async () => {
    const t = setup({
      board: (url) => (url.includes('lever.co') ? new Response('missing', { status: 404 }) : boardResponse(url)),
    });
    await runIngest([], t.deps);
    expect(t.boardCalls.filter((u) => u.includes('lever.co'))).toHaveLength(1);
  });

  it('recovers when the retry succeeds', async () => {
    let attempts = 0;
    const t = setup({
      board: (url) => {
        if (url.includes('lever.co') && attempts++ === 0) throw new TypeError('fetch failed');
        return boardResponse(url);
      },
    });
    await runIngest([], t.deps);
    expect(t.posted).toHaveLength(3);
  });

  it('exits non-zero when more than 20% of boards fail to fetch', async () => {
    const t = setup({
      board: (url) => (url.includes('ashbyhq') ? boardResponse(url) : new Response('down', { status: 500 })),
    });
    expect(await runIngest([], t.deps)).toBe(1);
  });

  it('counts a rejected sync as a failure', async () => {
    const t = setup();
    const base = t.deps.fetch;
    t.deps.fetch = (async (input: string | URL | Request, init?: RequestInit) =>
      String(input).startsWith('http://worker.test') ? new Response('nope', { status: 401 }) : base(input, init)) as typeof fetch;
    expect(await runIngest([], t.deps)).toBe(1);
    expect(t.output()).toMatch(/401/);
  });

  it('runs no more than six boards at once', async () => {
    const companies: Company[] = Array.from({ length: 20 }, (_, i) => ({
      source: 'ASHBY',
      slug: `co${i}`,
      company: `Co ${i}`,
    }));
    let inFlight = 0;
    let peak = 0;
    const t = setup({ companies, env: {} });
    t.deps.fetch = (async () => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return new Response(fixture('ashby.json'));
    }) as typeof fetch;
    await runIngest(['--dry-run'], t.deps);
    expect(peak).toBe(6);
  });

  it('sends at most 500 jobs per company, newest first', async () => {
    const jobs = Array.from({ length: 520 }, (_, i) => ({
      id: `id-${i}`,
      title: 'Software Engineering Intern',
      employmentType: 'Intern',
      location: 'Toronto, ON',
      publishedAt: new Date(Date.UTC(2026, 0, 1) + i * 3_600_000).toISOString(),
      isListed: true,
      isRemote: false,
      workplaceType: 'OnSite',
      jobUrl: `https://jobs.ashbyhq.com/big/${i}`,
      descriptionPlain: 'Python',
    }));
    const t = setup({
      companies: [{ source: 'ASHBY', slug: 'big', company: 'Big' }],
      board: () => Response.json({ jobs }),
    });
    await runIngest([], t.deps);
    const sent = (t.posted[0].body as { jobs: { externalId: string }[] }).jobs;
    expect(sent).toHaveLength(500);
    expect((t.posted[0].body as { truncated?: boolean }).truncated).toBe(true);
    expect(sent[0].externalId).toBe('id-519');
    expect(sent.some((j) => j.externalId === 'id-0')).toBe(false);
  });

  it('tolerates a few fetch failures across many companies', async () => {
    const companies: Company[] = [
      ...COMPANIES,
      { source: 'ASHBY', slug: 'ramp2', company: 'Ramp 2' },
      { source: 'ASHBY', slug: 'ramp3', company: 'Ramp 3' },
      { source: 'ASHBY', slug: 'broken', company: 'Broken' },
    ];
    const t = setup({
      companies,
      board: (url) => (url.includes('/broken') ? new Response('down', { status: 500 }) : boardResponse(url)),
    });
    expect(await runIngest([], t.deps)).toBe(0);
  });

  it('exits non-zero when any sync is rejected by the worker', async () => {
    const t = setup();
    const base = t.deps.fetch;
    t.deps.fetch = (async (input: string | URL | Request, init?: RequestInit) =>
      String(input).endsWith('/internal/jobs/sync') && String(init?.body).includes('"ramp"')
        ? new Response('bad', { status: 400 })
        : base(input, init)) as typeof fetch;
    expect(await runIngest([], t.deps)).toBe(1);
  });

  it('records a fetch failure with the worker', async () => {
    const t = setup({
      board: (url) => (url.includes('lever.co') ? new Response('missing', { status: 404 }) : boardResponse(url)),
    });
    await runIngest([], t.deps);
    const reports = t.internal.filter((c) => c.url.endsWith('/internal/jobs/source-error'));
    expect(reports).toEqual([
      {
        url: 'http://worker.test/internal/jobs/source-error',
        auth: 'Bearer s3cret',
        body: { source: 'LEVER', companySlug: 'palantir', company: 'Palantir', error: 'fetch failed: HTTP 404' },
      },
    ]);
  });

  it('skips the sync for an empty board', async () => {
    const t = setup({
      board: (url) => (url.includes('ashbyhq') ? Response.json({ jobs: [] }) : boardResponse(url)),
    });
    const code = await runIngest([], t.deps);
    expect(code).toBe(0);
    expect(t.posted.map((p) => (p.body as { companySlug: string }).companySlug).sort()).toEqual(['palantir', 'stripe']);
    expect(t.output()).toMatch(/ramp.*empty board, skipped/);
  });

  it('treats a board with the wrong shape as a fetch failure, not an empty one', async () => {
    const t = setup({
      board: (url) => (url.includes('ashbyhq') ? Response.json({ error: 'maintenance' }) : boardResponse(url)),
    });
    await runIngest([], t.deps);
    expect(t.posted.some((p) => (p.body as { companySlug: string }).companySlug === 'ramp')).toBe(false);
    expect(t.output()).toMatch(/ramp.*fetch failed/);
  });

  it('prunes once at the end of a successful run', async () => {
    const t = setup();
    await runIngest([], t.deps);
    const prunes = t.internal.filter((c) => c.url.endsWith('/internal/jobs/prune'));
    expect(prunes).toHaveLength(1);
    expect(prunes[0].auth).toBe('Bearer s3cret');
  });

  it('does not prune after a failed run or a dry run', async () => {
    const failed = setup({ board: () => new Response('down', { status: 500 }) });
    await runIngest([], failed.deps);
    expect(failed.internal.filter((c) => c.url.endsWith('/prune'))).toHaveLength(0);

    const dry = setup();
    await runIngest(['--dry-run'], dry.deps);
    expect(dry.internal).toHaveLength(0);
  });

  it('marks a payload as truncated only when it was cut', async () => {
    const t = setup();
    await runIngest([], t.deps);
    for (const post of t.posted) expect((post.body as { truncated?: boolean }).truncated).toBeUndefined();
  });
});
