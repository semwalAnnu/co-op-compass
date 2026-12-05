import type { WorkMode } from '../../../src/shared/contract';
import type { FetchOptions, RawPosting } from '../types';
import { getJson, ShapeError } from './http';

interface AshbyJob {
  id: string;
  title?: string;
  jobUrl?: string;
  location?: string | null;
  employmentType?: string | null;
  isListed?: boolean;
  isRemote?: boolean | null;
  workplaceType?: string | null;
  publishedAt?: string | null;
  descriptionPlain?: string | null;
  address?: { postalAddress?: { addressCountry?: string | null } | null } | null;
}

const WORKPLACE: Record<string, WorkMode> = { remote: 'REMOTE', hybrid: 'HYBRID', onsite: 'ONSITE' };

const COUNTRY: Record<string, string> = {
  canada: 'CA',
  ca: 'CA',
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  us: 'US',
};

function workMode(job: AshbyJob): WorkMode | null {
  const fromType = WORKPLACE[(job.workplaceType ?? '').toLowerCase()];
  if (fromType) return fromType;
  return job.isRemote ? 'REMOTE' : null;
}

export function parseAshby(body: unknown): RawPosting[] {
  const jobs = (body as { jobs?: unknown } | null)?.jobs;
  if (!Array.isArray(jobs)) throw new ShapeError('Ashby');
  return (jobs as AshbyJob[])
    .filter((job) => job.isListed !== false)
    .map((job) => ({
      externalId: job.id,
      title: (job.title ?? '').trim(),
      url: job.jobUrl ?? '',
      location: job.location?.trim() || null,
      description: job.descriptionPlain ?? '',
      employmentType: job.employmentType ?? null,
      workMode: workMode(job),
      countryHint: COUNTRY[(job.address?.postalAddress?.addressCountry ?? '').toLowerCase()] ?? null,
      postedAt: job.publishedAt ?? null,
    }));
}

export async function fetchAshby(slug: string, options: FetchOptions = {}): Promise<RawPosting[]> {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`;
  return parseAshby(await getJson(url, 30_000, options.fetch));
}
