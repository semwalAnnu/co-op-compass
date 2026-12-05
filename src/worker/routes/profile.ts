import { Hono } from 'hono';
import { UpdateProfileSchema } from '../../shared/contract';
import type { AppEnv } from '../env';
import * as jobsRepo from '../db/jobs';
import { validate } from '../middleware/errors';

export const profile = new Hono<AppEnv>();

profile.get('/', async (c) => c.json(await jobsRepo.getProfile(c.env.DB, c.get('userId'))));

profile.put('/', validate('json', UpdateProfileSchema), async (c) =>
  c.json(await jobsRepo.saveProfile(c.env.DB, c.get('userId'), c.req.valid('json'), c.get('now')())),
);

profile.delete('/', async (c) => {
  await jobsRepo.deleteProfile(c.env.DB, c.get('userId'));
  return c.body(null, 204);
});
