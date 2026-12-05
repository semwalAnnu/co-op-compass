import { Hono } from 'hono';
import { z } from 'zod';
import { JobLevelSchema } from '../../shared/contract';
import type { AppEnv } from '../env';
import * as jobsRepo from '../db/jobs';
import { notFound, validate } from '../middleware/errors';

const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);

const JobsQuerySchema = z.object({
  level: z.preprocess(blankToUndefined, JobLevelSchema.optional()),
  country: z.preprocess(
    blankToUndefined,
    z
      .string()
      .trim()
      .max(60)
      .transform((value) => value.toUpperCase())
      .optional(),
  ),
});

export const jobs = new Hono<AppEnv>();

jobs.get('/', validate('query', JobsQuerySchema), async (c) => {
  const filters = c.req.valid('query');
  return c.json(await jobsRepo.listJobs(c.env.DB, c.get('userId'), filters, c.get('now')()));
});

jobs.post('/:id/dismiss', async (c) => {
  const found = await jobsRepo.dismissJob(c.env.DB, c.get('userId'), c.req.param('id'), c.get('now')());
  if (!found) throw notFound('Job');
  return c.body(null, 204);
});

jobs.delete('/:id/dismiss', async (c) => {
  await jobsRepo.undismissJob(c.env.DB, c.get('userId'), c.req.param('id'));
  return c.body(null, 204);
});
