import { Hono } from 'hono';
import { z } from 'zod';
import { JobSourceSchema, SyncCompanyJobsSchema } from '../../shared/contract';
import type { AppEnv } from '../env';
import * as jobsRepo from '../db/jobs';
import { validate } from '../middleware/errors';
import { ingestAuth } from '../middleware/ingestAuth';

const SyncPayloadSchema = SyncCompanyJobsSchema.extend({ truncated: z.boolean().optional() });

const SourceErrorSchema = z.object({
  source: JobSourceSchema,
  companySlug: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(120),
  error: z.string().trim().min(1).max(500),
});

export const ingest = new Hono<AppEnv>();

ingest.use('*', ingestAuth());

ingest.post('/jobs/sync', validate('json', SyncPayloadSchema), async (c) =>
  c.json(await jobsRepo.syncCompanyJobs(c.env.DB, c.req.valid('json'), c.get('now')())),
);

ingest.post('/jobs/prune', async (c) => c.json(await jobsRepo.pruneJobs(c.env.DB, c.get('now')())));

ingest.post('/jobs/source-error', validate('json', SourceErrorSchema), async (c) => {
  await jobsRepo.recordSourceError(c.env.DB, c.req.valid('json'));
  return c.body(null, 204);
});
