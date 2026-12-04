// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ErrorBodySchema, ExtractResultSchema } from '../../shared/contract';
import { createHarness } from './helpers/harness';

const Results = ExtractResultSchema.array();

type Handler = (target: string, init?: RequestInit) => Promise<Response> | Response;

function microlink(data: unknown, status = 200) {
  return new Response(JSON.stringify({ status: status === 200 ? 'success' : 'fail', data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('POST /v1/extract', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;
  let handler: Handler;
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    return Promise.resolve(handler(url.searchParams.get('url') ?? '', init));
  });

  beforeEach(async () => {
    h = await createHarness({ extractTimeoutMs: 50 });
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const run = async (urls: unknown) => {
    const res = await h.request('POST', '/v1/extract', { user: 'user_a', body: { urls } });
    return res;
  };

  it('prefers JSON-LD JobPosting data over page metadata', async () => {
    handler = () =>
      microlink({
        title: 'Careers | Big Page Title',
        publisher: 'Greenhouse',
        logo: { url: 'https://cdn.example.com/meta-logo.png' },
        jsonld: [
          { '@type': 'Organization', name: 'Wrong' },
          {
            '@type': 'JobPosting',
            title: 'Software Developer Co-op (Winter 2027)',
            hiringOrganization: { name: 'Shopify', logo: 'https://cdn.example.com/shopify.png' },
            jobLocation: { address: { addressLocality: 'Ottawa', addressRegion: 'ON', addressCountry: 'CA' } },
          },
        ],
      });
    const res = await run(['https://boards.greenhouse.io/shopify/jobs/1']);
    expect(res.status).toBe(200);
    expect(Results.parse(await res.json())).toEqual([
      {
        ok: true,
        url: 'https://boards.greenhouse.io/shopify/jobs/1',
        company: 'Shopify',
        role: 'Software Developer Co-op (Winter 2027)',
        location: 'Ottawa, ON',
        companyLogo: 'https://cdn.example.com/shopify.png',
      },
    ]);
    const called = new URL(String(fetchMock.mock.calls[0][0]));
    expect(called.origin).toBe('https://api.microlink.io');
    expect(called.searchParams.get('url')).toBe('https://boards.greenhouse.io/shopify/jobs/1');
    expect(called.searchParams.get('data.jsonld.selectorAll')).toBe('script[type="application/ld+json"]');
    expect(called.searchParams.get('data.jsonld.attr')).toBe('text');
  });

  it('finds a JobPosting inside @graph with an array @type', async () => {
    handler = () =>
      microlink({
        title: 'ignored',
        jsonld: {
          '@context': 'https://schema.org',
          '@graph': [{ '@type': ['JobPosting'], title: 'Data Analyst Intern', hiringOrganization: 'RBC' }],
        },
      });
    const [result] = Results.parse(await (await run(['https://jobs.rbc.com/1'])).json());
    expect(result).toMatchObject({ ok: true, role: 'Data Analyst Intern', company: 'RBC', location: null });
  });

  it('falls back to page metadata when there is no JobPosting', async () => {
    handler = () =>
      microlink({
        title: 'Backend Engineer Intern',
        publisher: 'Wealthsimple',
        logo: { url: 'https://cdn.example.com/ws.png' },
      });
    const [result] = Results.parse(await (await run(['https://jobs.lever.co/wealthsimple/1'])).json());
    expect(result).toEqual({
      ok: true,
      url: 'https://jobs.lever.co/wealthsimple/1',
      company: 'Wealthsimple',
      role: 'Backend Engineer Intern',
      location: null,
      companyLogo: 'https://cdn.example.com/ws.png',
    });
  });

  it('guesses the company from the hostname as a last resort', async () => {
    handler = () => microlink({ title: 'QA Co-op' });
    const [result] = Results.parse(await (await run(['https://careers.telus.com/job/42'])).json());
    expect(result).toMatchObject({ ok: true, company: 'Telus', companyLogo: null });
  });

  it('reports a failed lookup per url without failing the batch', async () => {
    handler = (target) => (target.includes('bad') ? microlink(null, 502) : microlink({ title: 'Good Role', publisher: 'Good Co' }));
    const results = Results.parse(
      await (await run(['https://example.com/good', 'https://example.com/bad'])).json(),
    );
    expect(results[0]).toMatchObject({ ok: true, role: 'Good Role' });
    expect(results[1]).toMatchObject({ ok: false, url: 'https://example.com/bad' });
    expect(results[1].ok === false && results[1].error).toBeTruthy();
  });

  it('times out slow lookups', async () => {
    handler = (_target, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      });
    const [result] = Results.parse(await (await run(['https://slow.example.com/1'])).json());
    expect(result).toEqual({ ok: false, url: 'https://slow.example.com/1', error: 'Timed out' });
  });

  it('runs at most five lookups at once and keeps input order', async () => {
    let inFlight = 0;
    let peak = 0;
    handler = async (target) => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return microlink({ title: target, publisher: 'Co' });
    };
    const urls = Array.from({ length: 12 }, (_, i) => `https://example.com/job/${i}`);
    const results = Results.parse(await (await run(urls)).json());
    expect(peak).toBe(5);
    expect(results.map((r) => r.url)).toEqual(urls);
    expect(results.map((r) => r.ok && r.role)).toEqual(urls);
  });

  it.each([
    ['an empty list', []],
    ['more than 20 urls', Array.from({ length: 21 }, (_, i) => `https://example.com/${i}`)],
    ['an invalid url', ['not-a-url']],
  ])('rejects %s', async (_label, urls) => {
    const res = await run(urls);
    expect(res.status).toBe(400);
    expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('VALIDATION');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    'http://localhost:8787/admin',
    'http://api.localhost/x',
    'http://127.0.0.1/',
    'http://10.0.0.5/',
    'http://172.16.0.1/',
    'http://172.31.255.255/',
    'http://192.168.1.1/',
    'http://169.254.169.254/latest/meta-data',
    'http://0.0.0.0/',
    'http://[::1]/',
    'http://[fc00::1]/',
    'http://[fd12:3456::1]/',
    'http://[fe80::1]/',
  ])('refuses to look up %s', async (url) => {
    handler = () => microlink({ title: 'should not be called' });
    const [result] = Results.parse(await (await run([url])).json());
    expect(result).toEqual({ ok: false, url, error: 'URL not allowed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['http://172.32.0.1/', 'http://11.0.0.1/', 'https://localhost.example.com/'])(
    'still looks up public host %s',
    async (url) => {
      handler = () => microlink({ title: 'Role', publisher: 'Co' });
      const [result] = Results.parse(await (await run([url])).json());
      expect(result.ok).toBe(true);
    },
  );

  it('drops logos that are not http(s)', async () => {
    handler = (target) =>
      target.includes('ld')
        ? microlink({
            logo: { url: 'data:image/png;base64,AAAA' },
            jsonld: {
              '@type': 'JobPosting',
              title: 'Dev',
              hiringOrganization: { name: 'Co', logo: 'javascript:alert(1)' },
            },
          })
        : microlink({ title: 'Dev', publisher: 'Co', logo: { url: 'javascript:alert(1)' } });
    const results = Results.parse(await (await run(['https://example.com/ld', 'https://example.com/meta'])).json());
    expect(results.map((r) => r.ok && r.companyLogo)).toEqual([null, null]);
  });

  it('uses the pro endpoint with the api key when one is configured', async () => {
    h.env.MICROLINK_API_KEY = 'secret-key';
    handler = () => microlink({ title: 'Role', publisher: 'Co' });
    await run(['https://example.com/job']);
    const [input, init] = fetchMock.mock.calls[0];
    expect(new URL(String(input)).origin).toBe('https://pro.microlink.io');
    expect(new Headers(init?.headers).get('x-api-key')).toBe('secret-key');
  });

  it('uses the free endpoint without an api key header by default', async () => {
    handler = () => microlink({ title: 'Role', publisher: 'Co' });
    await run(['https://example.com/job']);
    const [input, init] = fetchMock.mock.calls[0];
    expect(new URL(String(input)).origin).toBe('https://api.microlink.io');
    expect(new Headers(init?.headers).has('x-api-key')).toBe(false);
  });

  it('requires auth', async () => {
    const res = await h.request('POST', '/v1/extract', { body: { urls: ['https://example.com'] } });
    expect(res.status).toBe(401);
  });
});
