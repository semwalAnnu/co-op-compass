import { htmlToText } from '../html';
import type { FetchOptions, RawPosting } from '../types';
import { getJson, ShapeError } from './http';

interface GreenhouseJob {
  id: number | string;
  title?: string;
  absolute_url?: string;
  location?: { name?: string | null } | null;
  updated_at?: string | null;
  first_published?: string | null;
  content?: string | null;
}

export function parseGreenhouse(body: unknown): RawPosting[] {
  const jobs = (body as { jobs?: unknown } | null)?.jobs;
  if (!Array.isArray(jobs)) throw new ShapeError('Greenhouse');
  return (jobs as GreenhouseJob[]).map((job) => ({
    externalId: String(job.id),
    title: (job.title ?? '').trim(),
    url: job.absolute_url ?? '',
    location: job.location?.name?.trim() || null,
    description: job.content ? htmlToText(job.content, true) : '',
    workMode: null,
    postedAt: job.first_published ?? job.updated_at ?? null,
  }));
}

export async function fetchGreenhouse(slug: string, options: FetchOptions = {}): Promise<RawPosting[]> {
  const query = options.light ? '' : '?content=true';
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs${query}`;
  return parseGreenhouse(await getJson(url, 30_000, options.fetch));
}
