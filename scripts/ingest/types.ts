import type { JobSource, WorkMode } from '../../src/shared/contract';

export interface Company {
  source: JobSource;
  slug: string;
  company: string;
}

// One posting as read from a board, before any filtering.
export interface RawPosting {
  externalId: string;
  title: string;
  url: string;
  location: string | null;
  description: string;
  employmentType?: string | null;
  workMode?: WorkMode | null;
  countryHint?: string | null;
  postedAt: string | number | null;
}

export interface FetchOptions {
  fetch?: typeof fetch;
  // Verification only needs titles, so the heavy description payloads can be skipped.
  light?: boolean;
}
