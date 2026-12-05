import { Hono } from 'hono';
import {
  BatchCreateSchema,
  CreateApplicationSchema,
  MoveApplicationSchema,
  RebalanceApplicationsSchema,
  UpdateApplicationSchema,
} from '../../shared/contract';
import type { AppEnv } from '../env';
import * as repo from '../db/repo';
import { notFound, validate } from '../middleware/errors';

export const applications = new Hono<AppEnv>();

const missing = () => notFound('Application');

applications.get('/', async (c) => c.json(await repo.listApplications(c.env.DB, c.get('userId'))));

applications.post('/', validate('json', CreateApplicationSchema), async (c) => {
  const [created] = await repo.createApplications(c.env.DB, c.get('userId'), [c.req.valid('json')], c.get('now')());
  return c.json(created, 201);
});

applications.post('/batch', validate('json', BatchCreateSchema), async (c) => {
  const { applications: inputs } = c.req.valid('json');
  const created = await repo.createApplications(c.env.DB, c.get('userId'), inputs, c.get('now')());
  return c.json(created, 201);
});


applications.post('/rebalance', validate('json', RebalanceApplicationsSchema), async (c) => {
  const { status } = c.req.valid('json');
  return c.json(await repo.rebalanceColumn(c.env.DB, c.get('userId'), status));
});

applications.get('/:id', async (c) => {
  const app = await repo.getApplication(c.env.DB, c.get('userId'), c.req.param('id'));
  if (!app) throw missing();
  return c.json(app);
});

applications.patch('/:id', validate('json', UpdateApplicationSchema), async (c) => {
  const app = await repo.updateApplication(
    c.env.DB,
    c.get('userId'),
    c.req.param('id'),
    c.req.valid('json'),
    c.get('now')(),
  );
  if (!app) throw missing();
  return c.json(app);
});

applications.post('/:id/move', validate('json', MoveApplicationSchema), async (c) => {
  const app = await repo.moveApplication(
    c.env.DB,
    c.get('userId'),
    c.req.param('id'),
    c.req.valid('json'),
    c.get('now')(),
  );
  if (!app) throw missing();
  return c.json(app);
});

applications.delete('/:id', async (c) => {
  const removed = await repo.deleteApplication(c.env.DB, c.get('userId'), c.req.param('id'));
  if (!removed) throw missing();
  return c.body(null, 204);
});

applications.get('/:id/events', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  if (!(await repo.getApplication(c.env.DB, userId, id))) throw missing();
  return c.json(await repo.listApplicationEvents(c.env.DB, userId, id));
});
