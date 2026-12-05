import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../env';
import { listEvents } from '../db/repo';
import { validate } from '../middleware/errors';

const EventsQuerySchema = z.object({
  since: z
    .string()
    .datetime({ offset: true })
    .transform((s) => new Date(s).toISOString())
    .optional(),
});

export const events = new Hono<AppEnv>();

events.get('/', validate('query', EventsQuerySchema), async (c) => {
  const { since } = c.req.valid('query');
  return c.json(await listEvents(c.env.DB, c.get('userId'), since));
});
