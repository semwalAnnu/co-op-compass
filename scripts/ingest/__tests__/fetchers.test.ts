// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { IngestJobSchema } from '../../../src/shared/contract';
import { fetchGreenhouse, parseGreenhouse } from '../fetchers/greenhouse';
import { fetchLever, parseLever } from '../fetchers/lever';
import { fetchAshby, parseAshby } from '../fetchers/ashby';
import { htmlToText } from '../html';
import { normalizePostings } from '../normalize';

const fixture = (name: string) => JSON.parse(readFileSync(resolve(__dirname, 'fixtures', name), 'utf8'));

describe('htmlToText', () => {
  it('decodes escaped markup, strips tags and collapses whitespace', () => {
    const text = htmlToText('&lt;h2&gt;About&amp;nbsp;us&lt;/h2&gt;&lt;p&gt;We use C++ &amp;amp; Rust&lt;/p&gt;', true);
    expect(text).toBe('About us\nWe use C++ & Rust');
  });

  it('drops script and style blocks', () => {
    expect(htmlToText('<style>p{color:red}</style><p>Hi</p><script>x()</script>')).toBe('Hi');
  });

  it('decodes numeric entities', () => {
    expect(htmlToText('caf&#233; &#x2014; ok')).toBe('café — ok');
  });
});

describe('greenhouse', () => {
  const raw = parseGreenhouse(fixture('greenhouse.json'));

  it('reads every posting with plain-text descriptions', () => {
    expect(raw).toHaveLength(3);
    expect(raw[0]).toMatchObject({
      externalId: '8194287',
      title: 'Data Analyst, Intern',
      url: 'https://stripe.com/jobs/search?gh_jid=8194287',
      location: 'Toronto',
      postedAt: '2026-10-01T11:05:36-04:00',
      workMode: null,
    });
    for (const posting of raw) {
      expect(posting.description).not.toMatch(/<[a-z]|&lt;|&amp;|&nbsp;/i);
    }
  });

  it('keeps only student and new grad roles once normalized', () => {
    const { jobs, invalid } = normalizePostings(raw);
    expect(invalid).toBe(0);
    expect(jobs.map((j) => [j.externalId, j.level, j.country, j.term])).toEqual([
      ['8194287', 'INTERNSHIP', 'CA', null],
      ['8241260', 'INTERNSHIP', 'US', 'SUMMER_2027'],
    ]);
    expect(jobs[0].postedAt).toBe('2026-10-01T15:05:36.000Z');
    expect(jobs[1].tags).toEqual(expect.arrayContaining(['Java', 'JavaScript']));
    for (const job of jobs) IngestJobSchema.parse(job);
  });

  it('asks for content from the board API', async () => {
    const calls: string[] = [];
    const fetchImpl = async (url: string | URL | Request) => {
      calls.push(String(url));
      return new Response(JSON.stringify(fixture('greenhouse.json')));
    };
    const postings = await fetchGreenhouse('stripe', { fetch: fetchImpl as typeof fetch });
    expect(calls).toEqual(['https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true']);
    expect(postings).toHaveLength(3);
  });
});

describe('lever', () => {
  const raw = parseLever(fixture('lever.json'));

  it('reads postings including list sections and the commitment', () => {
    expect(raw).toHaveLength(3);
    expect(raw[0]).toMatchObject({
      externalId: 'bd7766c4-6aea-4b37-8d47-a8864bb9bd69',
      title: 'Finance Operator Intern',
      url: 'https://jobs.lever.co/palantir/bd7766c4-6aea-4b37-8d47-a8864bb9bd69',
      location: 'New York, NY',
      employmentType: 'Internship',
      workMode: 'HYBRID',
      countryHint: 'US',
    });
    expect(raw[0].description).toContain(fixture('lever.json')[0].lists[0].text);
  });

  it('normalizes levels, work mode and the posted date', () => {
    const { jobs } = normalizePostings(raw);
    expect(jobs.map((j) => [j.title, j.level, j.workMode, j.country])).toEqual([
      ['Finance Operator Intern', 'INTERNSHIP', 'HYBRID', 'US'],
      ['Deployment Strategist, New Grad - Intel, US Government', 'NEW_GRAD', 'ONSITE', 'US'],
    ]);
    expect(jobs[0].postedAt).toBe(new Date(1793405734399).toISOString());
  });

  it('calls the postings API in json mode', async () => {
    const calls: string[] = [];
    const fetchImpl = async (url: string | URL | Request) => {
      calls.push(String(url));
      return new Response(JSON.stringify(fixture('lever.json')));
    };
    await fetchLever('palantir', { fetch: fetchImpl as typeof fetch });
    expect(calls).toEqual(['https://api.lever.co/v0/postings/palantir?mode=json']);
  });
});

describe('ashby', () => {
  const body = fixture('ashby.json');
  const raw = parseAshby(body);

  it('reads postings with their workplace flags', () => {
    expect(raw).toHaveLength(4);
    expect(raw[0]).toMatchObject({
      externalId: 'b39ceb08-a0a7-4f8b-a760-2fb88e209956',
      title: 'Applied Scientist Intern',
      url: 'https://jobs.ashbyhq.com/ramp/b39ceb08-a0a7-4f8b-a760-2fb88e209956',
      location: 'New York, NY (HQ)',
      employmentType: 'Intern',
      workMode: 'HYBRID',
      postedAt: '2026-09-15T01:44:04.643+00:00',
    });
    expect(raw[3].workMode).toBe('ONSITE');
  });

  it('skips unlisted postings', () => {
    const hidden = { ...body, jobs: body.jobs.map((j: object, i: number) => (i === 0 ? { ...j, isListed: false } : j)) };
    expect(parseAshby(hidden).map((p) => p.externalId)).not.toContain('b39ceb08-a0a7-4f8b-a760-2fb88e209956');
  });

  it('normalizes to internship and new grad roles', () => {
    const { jobs } = normalizePostings(raw);
    expect(jobs.map((j) => [j.title, j.level, j.workMode])).toEqual([
      ['Applied Scientist Intern', 'INTERNSHIP', 'HYBRID'],
      ['University Grad | Customer Experience Associate', 'NEW_GRAD', 'HYBRID'],
      ['Software Engineering Intern, Backend', 'INTERNSHIP', 'ONSITE'],
    ]);
  });

  it('calls the job board API', async () => {
    const calls: string[] = [];
    const fetchImpl = async (url: string | URL | Request) => {
      calls.push(String(url));
      return new Response(JSON.stringify(body));
    };
    await fetchAshby('ramp', { fetch: fetchImpl as typeof fetch });
    expect(calls).toEqual(['https://api.ashbyhq.com/posting-api/job-board/ramp']);
  });

  it('throws with the status when a board is missing', async () => {
    const fetchImpl = async () => new Response('not found', { status: 404 });
    await expect(fetchAshby('nope', { fetch: fetchImpl as typeof fetch })).rejects.toMatchObject({ status: 404 });
  });
});

describe('unexpected board shapes', () => {
  it.each([
    ['greenhouse', parseGreenhouse, [{ error: 'x' }, { jobs: 'nope' }, null, []]],
    ['lever', parseLever, [{ ok: false }, null, 'text']],
    ['ashby', parseAshby, [{ error: 'x' }, { jobs: {} }, null, []]],
  ] as const)('%s throws instead of returning an empty list', (_name, parse, bodies) => {
    for (const body of bodies) expect(() => (parse as (b: unknown) => unknown)(body)).toThrow(/unexpected/i);
  });

  it('still accepts a genuinely empty board', () => {
    expect(parseGreenhouse({ jobs: [] })).toEqual([]);
    expect(parseLever([])).toEqual([]);
    expect(parseAshby({ jobs: [] })).toEqual([]);
  });
});

describe('normalizePostings', () => {
  const base = {
    externalId: '1',
    title: 'Software Developer Co-op (Winter 2027)',
    url: 'https://example.com/jobs/1',
    location: 'Remote - Canada',
    description: 'Work with TypeScript and React.',
    postedAt: null,
  };

  it('falls back to text for work mode and the description for term', () => {
    const { jobs } = normalizePostings([
      { ...base, title: 'Software Developer Co-op', description: 'This is a Fall 2027 work term using Go.' },
    ]);
    expect(jobs[0]).toMatchObject({ level: 'COOP', term: 'FALL_2027', workMode: 'REMOTE', country: 'CA' });
  });

  it('only reads the first 2000 characters of the description for the term', () => {
    const { jobs } = normalizePostings([
      { ...base, title: 'Software Developer Co-op', description: `${'x '.repeat(1200)} Summer 2027` },
    ]);
    expect(jobs[0].term).toBeNull();
  });

  it('uses a country hint only when the location says nothing', () => {
    const { jobs } = normalizePostings([
      { ...base, externalId: 'a', location: 'Anywhere', countryHint: 'CA' },
      { ...base, externalId: 'b', location: 'Berlin', countryHint: 'DE' },
    ]);
    expect(jobs.map((j) => j.country)).toEqual(['CA', null]);
  });

  it('tags skills from the title and description', () => {
    const { jobs } = normalizePostings([base]);
    expect(jobs[0].tags).toEqual(expect.arrayContaining(['TypeScript', 'React']));
  });

  it('drops postings that fail validation and counts them', () => {
    const { jobs, invalid } = normalizePostings([base, { ...base, externalId: '2', url: 'not a url' }]);
    expect(jobs).toHaveLength(1);
    expect(invalid).toBe(1);
  });

  it('de-duplicates by external id', () => {
    const { jobs } = normalizePostings([base, base]);
    expect(jobs).toHaveLength(1);
  });

  it('turns unparseable dates into null', () => {
    const { jobs } = normalizePostings([{ ...base, postedAt: 'soon' }]);
    expect(jobs[0].postedAt).toBeNull();
  });
});
