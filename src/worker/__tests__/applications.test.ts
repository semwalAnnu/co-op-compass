// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import {
  ApplicationSchema,
  ErrorBodySchema,
  POSITION_GAP,
  type Application,
  type CreateApplicationInput,
} from '../../shared/contract';
import { createHarness } from './helpers/harness';

const AppStrict = ApplicationSchema.strict();

describe('applications', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness();
  });

  async function create(user: string, input: Partial<CreateApplicationInput> = {}): Promise<Application> {
    const res = await h.request('POST', '/v1/applications', {
      user,
      body: { company: 'Shopify', role: 'Backend Developer Co-op', ...input },
    });
    expect(res.status).toBe(201);
    return AppStrict.parse(await res.json());
  }

  async function expectError(res: Response, status: number, code: string) {
    expect(res.status).toBe(status);
    const body = ErrorBodySchema.parse(await res.json());
    expect(body.error.code).toBe(code);
    return body;
  }

  describe('create', () => {
    it('creates an application with defaults and returns the contract shape', async () => {
      const app = await create('user_a', { url: 'https://jobs.example.com/1', workMode: 'HYBRID' });
      expect(app).toMatchObject({
        company: 'Shopify',
        role: 'Backend Developer Co-op',
        url: 'https://jobs.example.com/1',
        workMode: 'HYBRID',
        status: 'SAVED',
        position: POSITION_GAP,
        location: null,
        deadline: null,
        appliedAt: null,
        notes: null,
      });
      expect(app.createdAt).toBe(app.updatedAt);
      expect(app.statusChangedAt).toBe(app.createdAt);
    });

    it('appends new applications to the end of their column', async () => {
      const a = await create('user_a');
      const b = await create('user_a');
      const c = await create('user_a', { status: 'APPLIED' });
      expect(a.position).toBe(POSITION_GAP);
      expect(b.position).toBe(2 * POSITION_GAP);
      expect(c.position).toBe(POSITION_GAP);
    });

    it('does not count other users when picking a position', async () => {
      await create('user_b');
      await create('user_b');
      const a = await create('user_a');
      expect(a.position).toBe(POSITION_GAP);
    });

    it('sets appliedAt when created straight into APPLIED', async () => {
      const app = await create('user_a', { status: 'APPLIED' });
      expect(app.appliedAt).toBe(app.createdAt);
    });

    it('records a creation event with no previous status', async () => {
      const app = await create('user_a');
      const res = await h.request('GET', `/v1/applications/${app.id}/events`, { user: 'user_a' });
      const events = await res.json();
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({ applicationId: app.id, fromStatus: null, toStatus: 'SAVED' });
    });

    it('rejects a body that fails the schema', async () => {
      const res = await h.request('POST', '/v1/applications', {
        user: 'user_a',
        body: { company: '', role: 'x', url: 'not a url', status: 'NOPE' },
      });
      const body = await expectError(res, 400, 'VALIDATION');
      expect(body.error.details).toBeTruthy();
    });

    it.each([['url', 'javascript:alert(1)'], ['companyLogo', 'ftp://example.com/logo.png']])(
      'rejects a non-http %s',
      async (field, value) => {
        const res = await h.request('POST', '/v1/applications', {
          user: 'user_a',
          body: { company: 'A', role: 'B', [field]: value },
        });
        await expectError(res, 400, 'VALIDATION');
      },
    );

    it('rejects malformed JSON as a validation error', async () => {
      const res = await h.request('POST', '/v1/applications', { user: 'user_a', rawBody: '{nope' });
      await expectError(res, 400, 'VALIDATION');
    });
  });

  describe('batch', () => {
    it('creates every application in one call with increasing positions', async () => {
      await create('user_a');
      const res = await h.request('POST', '/v1/applications/batch', {
        user: 'user_a',
        body: {
          applications: [
            { company: 'A', role: 'r' },
            { company: 'B', role: 'r' },
            { company: 'C', role: 'r', status: 'APPLIED' },
          ],
        },
      });
      expect(res.status).toBe(201);
      const apps = AppStrict.array().parse(await res.json());
      expect(apps.map((a) => [a.company, a.status, a.position])).toEqual([
        ['A', 'SAVED', 2 * POSITION_GAP],
        ['B', 'SAVED', 3 * POSITION_GAP],
        ['C', 'APPLIED', POSITION_GAP],
      ]);
      const events = await (await h.request('GET', '/v1/events', { user: 'user_a' })).json();
      expect(events).toHaveLength(4);
    });

    it('writes nothing when one row is invalid', async () => {
      const res = await h.request('POST', '/v1/applications/batch', {
        user: 'user_a',
        body: { applications: [{ company: 'A', role: 'r' }, { company: '', role: 'r' }] },
      });
      await expectError(res, 400, 'VALIDATION');
      const list = await (await h.request('GET', '/v1/applications', { user: 'user_a' })).json();
      expect(list).toEqual([]);
    });

    it('rejects an empty batch', async () => {
      const res = await h.request('POST', '/v1/applications/batch', {
        user: 'user_a',
        body: { applications: [] },
      });
      await expectError(res, 400, 'VALIDATION');
    });
  });

  describe('read', () => {
    it('lists applications in pipeline order, then by position', async () => {
      const rejected = await create('user_a', { company: 'R', status: 'REJECTED' });
      const saved2 = await create('user_a', { company: 'S2' });
      const applied = await create('user_a', { company: 'A', status: 'APPLIED' });
      const offer = await create('user_a', { company: 'O', status: 'OFFER' });
      await h.request('POST', `/v1/applications/${saved2.id}/move`, {
        user: 'user_a',
        body: { status: 'SAVED', position: 1 },
      });
      const saved1 = await create('user_a', { company: 'S1' });

      const res = await h.request('GET', '/v1/applications', { user: 'user_a' });
      const list = AppStrict.array().parse(await res.json());
      expect(list.map((a) => a.id)).toEqual([saved2.id, saved1.id, applied.id, offer.id, rejected.id]);
    });

    it('gets one application by id', async () => {
      const app = await create('user_a');
      const res = await h.request('GET', `/v1/applications/${app.id}`, { user: 'user_a' });
      expect(res.status).toBe(200);
      expect(AppStrict.parse(await res.json())).toEqual(app);
    });

    it('returns 404 for an unknown id', async () => {
      await expectError(await h.request('GET', '/v1/applications/missing', { user: 'user_a' }), 404, 'NOT_FOUND');
    });
  });

  describe('update', () => {
    it('patches only the given fields and bumps updatedAt', async () => {
      const app = await create('user_a', { location: 'Toronto, ON', notes: 'Referral from Sam' });
      h.clock.now = new Date(Date.now() + 60_000);
      const res = await h.request('PATCH', `/v1/applications/${app.id}`, {
        user: 'user_a',
        body: { role: 'Platform Co-op', notes: null, deadline: '2027-01-15' },
      });
      expect(res.status).toBe(200);
      const updated = AppStrict.parse(await res.json());
      expect(updated).toMatchObject({
        role: 'Platform Co-op',
        notes: null,
        deadline: '2027-01-15',
        location: 'Toronto, ON',
        company: 'Shopify',
        status: 'SAVED',
      });
      expect(updated.updatedAt).not.toBe(app.updatedAt);
      expect(updated.statusChangedAt).toBe(app.statusChangedAt);
    });

    it('rejects an empty patch', async () => {
      const app = await create('user_a');
      const res = await h.request('PATCH', `/v1/applications/${app.id}`, { user: 'user_a', body: {} });
      await expectError(res, 400, 'VALIDATION');
    });

    it('rejects a bad deadline format', async () => {
      const app = await create('user_a');
      const res = await h.request('PATCH', `/v1/applications/${app.id}`, {
        user: 'user_a',
        body: { deadline: '15/01/2027' },
      });
      await expectError(res, 400, 'VALIDATION');
    });

    it('ignores status in a patch so moves stay the only way to change it', async () => {
      const app = await create('user_a');
      const res = await h.request('PATCH', `/v1/applications/${app.id}`, {
        user: 'user_a',
        body: { status: 'OFFER', company: 'Stripe' },
      });
      const updated = AppStrict.parse(await res.json());
      expect(updated.status).toBe('SAVED');
      expect(updated.company).toBe('Stripe');
    });
  });

  describe('move', () => {
    it('changes status and position and records an event', async () => {
      const app = await create('user_a');
      h.clock.now = new Date(Date.now() + 60_000);
      const res = await h.request('POST', `/v1/applications/${app.id}/move`, {
        user: 'user_a',
        body: { status: 'INTERVIEW', position: 512.5 },
      });
      expect(res.status).toBe(200);
      const moved = AppStrict.parse(await res.json());
      expect(moved.status).toBe('INTERVIEW');
      expect(moved.position).toBe(512.5);
      expect(moved.statusChangedAt).toBe(h.clock.now.toISOString());

      const events = await (await h.request('GET', `/v1/applications/${app.id}/events`, { user: 'user_a' })).json();
      expect(events.map((e: { fromStatus: string | null; toStatus: string }) => [e.fromStatus, e.toStatus])).toEqual([
        [null, 'SAVED'],
        ['SAVED', 'INTERVIEW'],
      ]);
    });

    it('reorders within a column without writing an event', async () => {
      const app = await create('user_a');
      const res = await h.request('POST', `/v1/applications/${app.id}/move`, {
        user: 'user_a',
        body: { status: 'SAVED', position: 3.25 },
      });
      const moved = AppStrict.parse(await res.json());
      expect(moved.position).toBe(3.25);
      expect(moved.statusChangedAt).toBe(app.statusChangedAt);
      const events = await (await h.request('GET', `/v1/applications/${app.id}/events`, { user: 'user_a' })).json();
      expect(events).toHaveLength(1);
    });

    it('sets appliedAt on the first move into APPLIED only', async () => {
      const app = await create('user_a');
      const first = new Date(Date.now() + 60_000);
      h.clock.now = first;
      const move = (status: string) =>
        h.request('POST', `/v1/applications/${app.id}/move`, { user: 'user_a', body: { status, position: 1 } });

      const applied = AppStrict.parse(await (await move('APPLIED')).json());
      expect(applied.appliedAt).toBe(first.toISOString());

      h.clock.now = new Date(Date.now() + 120_000);
      await move('INTERVIEW');
      const again = AppStrict.parse(await (await move('APPLIED')).json());
      expect(again.appliedAt).toBe(first.toISOString());
    });

    it('returns 404 rather than failing when the application is deleted mid-move', async () => {
      const app = await create('user_a');
      const real = h.env.DB;
      h.env.DB = {
        prepare: real.prepare.bind(real),
        batch: async (statements: Parameters<typeof real.batch>[0]) => {
          h.raw.prepare('DELETE FROM applications WHERE id = ?').run(app.id);
          return real.batch(statements);
        },
      } as unknown as typeof real;
      const res = await h.request('POST', `/v1/applications/${app.id}/move`, {
        user: 'user_a',
        body: { status: 'APPLIED', position: 1 },
      });
      await expectError(res, 404, 'NOT_FOUND');
    });

    it('rebalances the column when the new position collides with a neighbour', async () => {
      const a = await create('user_a', { company: 'A' });
      const b = await create('user_a', { company: 'B' });
      const c = await create('user_a', { company: 'C', status: 'APPLIED' });
      const res = await h.request('POST', `/v1/applications/${c.id}/move`, {
        user: 'user_a',
        body: { status: 'SAVED', position: a.position },
      });
      expect(res.status).toBe(200);
      const moved = AppStrict.parse(await res.json());
      expect(moved.status).toBe('SAVED');
      expect(moved.position).toBe(POSITION_GAP);

      const list = AppStrict.array().parse(await (await h.request('GET', '/v1/applications', { user: 'user_a' })).json());
      expect(list.map((x) => [x.id, x.position])).toEqual([
        [c.id, POSITION_GAP],
        [a.id, 2 * POSITION_GAP],
        [b.id, 3 * POSITION_GAP],
      ]);
    });

    it('rejects a non-numeric position', async () => {
      const app = await create('user_a');
      const res = await h.request('POST', `/v1/applications/${app.id}/move`, {
        user: 'user_a',
        body: { status: 'APPLIED', position: 'top' },
      });
      await expectError(res, 400, 'VALIDATION');
    });
  });

  describe('rebalance', () => {
    it('renumbers a column in gap steps and keeps its order', async () => {
      const a = await create('user_a', { company: 'A' });
      const b = await create('user_a', { company: 'B' });
      const c = await create('user_a', { company: 'C' });
      const other = await create('user_a', { company: 'Other', status: 'APPLIED' });
      const theirs = await create('user_b');
      const move = (id: string, position: number) =>
        h.request('POST', `/v1/applications/${id}/move`, { user: 'user_a', body: { status: 'SAVED', position } });
      await move(c.id, 0.5);
      await move(b.id, 0.75);

      const res = await h.request('POST', '/v1/applications/rebalance', { user: 'user_a', body: { status: 'SAVED' } });
      expect(res.status).toBe(200);
      const column = AppStrict.array().parse(await res.json());
      expect(column.map((x) => [x.id, x.position])).toEqual([
        [c.id, POSITION_GAP],
        [b.id, 2 * POSITION_GAP],
        [a.id, 3 * POSITION_GAP],
      ]);

      const get = async (user: string, id: string) =>
        AppStrict.parse(await (await h.request('GET', `/v1/applications/${id}`, { user })).json());
      expect(await get('user_a', other.id)).toEqual(other);
      expect(await get('user_b', theirs.id)).toEqual(theirs);
    });

    it('returns an empty list for an empty column', async () => {
      const res = await h.request('POST', '/v1/applications/rebalance', { user: 'user_a', body: { status: 'OFFER' } });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
    });

    it('rejects an unknown status', async () => {
      const res = await h.request('POST', '/v1/applications/rebalance', { user: 'user_a', body: { status: 'NOPE' } });
      await expectError(res, 400, 'VALIDATION');
    });
  });

  describe('delete', () => {
    it('removes the application and its history', async () => {
      const app = await create('user_a');
      const res = await h.request('DELETE', `/v1/applications/${app.id}`, { user: 'user_a' });
      expect(res.status).toBe(204);
      expect(await res.text()).toBe('');
      await expectError(await h.request('GET', `/v1/applications/${app.id}`, { user: 'user_a' }), 404, 'NOT_FOUND');
      const remaining = h.raw.prepare('SELECT COUNT(*) AS n FROM status_events').get();
      expect(remaining?.n).toBe(0);
    });

    it('returns 404 when the application does not exist', async () => {
      await expectError(await h.request('DELETE', '/v1/applications/missing', { user: 'user_a' }), 404, 'NOT_FOUND');
    });
  });

  describe('ownership isolation', () => {
    let theirs: Application;

    beforeEach(async () => {
      theirs = await create('user_b', { notes: 'private' });
    });

    it('hides other users from the list', async () => {
      await create('user_a');
      const list = await (await h.request('GET', '/v1/applications', { user: 'user_a' })).json();
      expect(list).toHaveLength(1);
      expect(list[0].id).not.toBe(theirs.id);
    });

    it.each([
      ['GET', ''],
      ['PATCH', ''],
      ['POST', '/move'],
      ['DELETE', ''],
      ['GET', '/events'],
    ])('returns 404 for %s on another user\'s application%s', async (method, suffix) => {
      const body =
        method === 'PATCH' ? { company: 'Hijacked' } : suffix === '/move' ? { status: 'OFFER', position: 1 } : undefined;
      const res = await h.request(method, `/v1/applications/${theirs.id}${suffix}`, { user: 'user_a', body });
      await expectError(res, 404, 'NOT_FOUND');

      const still = AppStrict.parse(
        await (await h.request('GET', `/v1/applications/${theirs.id}`, { user: 'user_b' })).json(),
      );
      expect(still).toEqual(theirs);
    });

    it('keeps other users out of the analytics event feed', async () => {
      const events = await (await h.request('GET', '/v1/events', { user: 'user_a' })).json();
      expect(events).toEqual([]);
    });
  });
});
