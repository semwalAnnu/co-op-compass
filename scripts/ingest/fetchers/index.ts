import type { JobSource } from '../../../src/shared/contract';
import type { FetchOptions, RawPosting } from '../types';
import { fetchAshby } from './ashby';
import { fetchGreenhouse } from './greenhouse';
import { fetchLever } from './lever';

export const FETCHERS: Record<JobSource, (slug: string, options?: FetchOptions) => Promise<RawPosting[]>> = {
  GREENHOUSE: fetchGreenhouse,
  LEVER: fetchLever,
  ASHBY: fetchAshby,
};

export { HttpError } from './http';
