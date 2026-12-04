// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { ErrorBodySchema, StatusEventSchema } from '../../shared/contract';
import { createHarness } from './helpers/harness';

const EventsStrict = StatusEventSchema.strict().array();

describe('events feed', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness();
  });

  async function seed() {
    h.clock.now = new Date('2026-11-01T10:00:00.000Z');
    const res = await h.request('POST', '/v1/applications', { user: 'user_a', body: { company: 'Wealthsimple', role: 'Dev' } });
    const app = await res.json();
    h.clock.now = new Date('2026-11-20T10:00:00.000Z');
    await h.request('POST', `/v1/applications/${app.id}/move`, { user: 'user_a', body: { status: 'APPLIED', position: 1 } });
    h.clock.now = new Date('2026-12-01T10:00:00.000Z');
    await h.request('POST', `/v1/applications/${app.id}/move`, { user: 'user_a', body: { status: 'INTERVIEW', position: 1 } });
    return app;
  }

  it('returns every event for the user in time order', async () => {
    const app = await seed();
    const res = await h.request('GET', '/v1/events', { user: 'user_a' });
    expect(res.status).toBe(200);
    const events = EventsStrict.parse(await res.json());
    expect(events.map((e) => e.toStatus)).toEqual(['SAVED', 'APPLIED', 'INTERVIEW']);
    expect(events.every((e) => e.applicationId === app.id)).toBe(true);
  });

  it('filters by since', async () => {
    await seed();
    const res = await h.request('GET', '/v1/events?since=2026-11-15T00:00:00.000Z', { user: 'user_a' });
    const events = EventsStrict.parse(await res.json());
    expect(events.map((e) => e.toStatus)).toEqual(['APPLIED', 'INTERVIEW']);
  });

  it('caps the feed at the newest 5000 events, oldest first', async () => {
    const app = await seed();
    const insert = h.raw.prepare(
      "INSERT INTO status_events (id, application_id, user_id, from_status, to_status, at) VALUES (?, ?, 'user_a', 'SAVED', 'APPLIED', ?)",
    );
    h.raw.exec('BEGIN');
    for (let i = 0; i < 5000; i++) {
      insert.run(`bulk-${i}`, app.id, new Date(Date.UTC(2026, 11, 2, 0, 0, i)).toISOString());
    }
    h.raw.exec('COMMIT');

    const events = EventsStrict.parse(await (await h.request('GET', '/v1/events', { user: 'user_a' })).json());
    expect(events).toHaveLength(5000);
    expect(events[0].id).toBe('bulk-0');
    expect(events.at(-1)?.id).toBe('bulk-4999');
  });

  it('rejects a since value that is not an ISO timestamp', async () => {
    const res = await h.request('GET', '/v1/events?since=last-week', { user: 'user_a' });
    expect(res.status).toBe(400);
    expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('VALIDATION');
  });
});
