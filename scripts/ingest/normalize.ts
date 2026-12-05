import { IngestJobSchema, type IngestJob } from '../../src/shared/contract';
import { detectCountry, detectLevel, detectWorkMode, parseTerm } from '../../src/shared/matching';
import { extractSkills } from '../../src/shared/skills';
import type { RawPosting } from './types';

const KNOWN_COUNTRIES = new Set(['CA', 'US']);
const MAX_TAGS = 80;

function toIso(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export interface NormalizeResult {
  jobs: IngestJob[];
  invalid: number;
}

export function normalizePostings(postings: RawPosting[]): NormalizeResult {
  const jobs: IngestJob[] = [];
  const seen = new Set<string>();
  let invalid = 0;

  for (const posting of postings) {
    const level = detectLevel(posting.title, posting.employmentType);
    if (!level || seen.has(posting.externalId)) continue;

    const location = posting.location ? posting.location.slice(0, 300) : null;
    const hint = posting.countryHint?.toUpperCase() ?? null;
    const candidate = {
      externalId: posting.externalId,
      title: posting.title,
      url: posting.url,
      location,
      country: detectCountry(location) ?? (hint && KNOWN_COUNTRIES.has(hint) ? hint : null),
      workMode: posting.workMode ?? detectWorkMode(`${location ?? ''} ${posting.title}`),
      level,
      term: parseTerm(posting.title) ?? parseTerm(posting.description.slice(0, 2000)),
      tags: extractSkills(`${posting.title}\n${posting.description}`).slice(0, MAX_TAGS),
      postedAt: toIso(posting.postedAt),
    };

    const parsed = IngestJobSchema.safeParse(candidate);
    if (!parsed.success) {
      invalid++;
      continue;
    }
    seen.add(posting.externalId);
    jobs.push(parsed.data);
  }

  return { jobs, invalid };
}
