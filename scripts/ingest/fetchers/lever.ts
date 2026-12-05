import type { WorkMode } from '../../../src/shared/contract';
import { htmlToText } from '../html';
import type { FetchOptions, RawPosting } from '../types';
import { getJson, ShapeError } from './http';

interface LeverPosting {
  id: string;
  text?: string;
  hostedUrl?: string;
  categories?: { commitment?: string | null; location?: string | null } | null;
  country?: string | null;
  workplaceType?: string | null;
  createdAt?: number | null;
  descriptionPlain?: string | null;
  additionalPlain?: string | null;
  lists?: { text?: string; content?: string }[] | null;
}

const WORKPLACE: Record<string, WorkMode> = { remote: 'REMOTE', hybrid: 'HYBRID', onsite: 'ONSITE', 'on-site': 'ONSITE' };

export function parseLever(body: unknown): RawPosting[] {
  if (!Array.isArray(body)) throw new ShapeError('Lever');
  const postings = body as LeverPosting[];
  return postings.map((p) => {
    const lists = (p.lists ?? []).map((l) => `${l.text ?? ''}\n${htmlToText(l.content ?? '')}`);
    return {
      externalId: p.id,
      title: (p.text ?? '').trim(),
      url: p.hostedUrl ?? '',
      location: p.categories?.location?.trim() || null,
      description: [p.descriptionPlain ?? '', ...lists, p.additionalPlain ?? ''].filter(Boolean).join('\n'),
      employmentType: p.categories?.commitment ?? null,
      workMode: WORKPLACE[(p.workplaceType ?? '').toLowerCase()] ?? null,
      countryHint: p.country ?? null,
      postedAt: p.createdAt ?? null,
    };
  });
}

export async function fetchLever(slug: string, options: FetchOptions = {}): Promise<RawPosting[]> {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`;
  return parseLever(await getJson(url, 45_000, options.fetch));
}
