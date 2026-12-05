// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import { ErrorBodySchema, ProfileSchema, type UpdateProfileInput } from '../../shared/contract';
import { createHarness } from './helpers/harness';

const ProfileStrict = ProfileSchema.strict();

const input = (overrides: Partial<UpdateProfileInput> = {}): UpdateProfileInput => ({
  skills: ['Python', 'React'],
  levels: ['INTERNSHIP', 'COOP'],
  terms: ['SUMMER_2027'],
  locations: ['Toronto'],
  remoteOk: true,
  ...overrides,
});

describe('profile', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness();
    h.clock.now = new Date('2026-12-01T09:00:00.000Z');
  });

  const get = async (user: string) => {
    const res = await h.request('GET', '/v1/profile', { user });
    expect(res.status).toBe(200);
    return res.json();
  };

  const put = (user: string, body: unknown) => h.request('PUT', '/v1/profile', { user, body });

  it('requires a session', async () => {
    expect((await h.request('GET', '/v1/profile')).status).toBe(401);
  });

  it('returns null before a profile is saved', async () => {
    expect(await get('user_a')).toBeNull();
  });

  it('saves and reads back a profile', async () => {
    const res = await put('user_a', input());
    expect(res.status).toBe(200);
    const saved = ProfileStrict.parse(await res.json());
    expect(saved).toEqual({ ...input(), updatedAt: '2026-12-01T09:00:00.000Z' });
    expect(await get('user_a')).toEqual(saved);
  });

  it('normalizes and de-duplicates skills', async () => {
    const res = await put('user_a', input({ skills: ['reactjs', 'React', ' python ', 'Python', 'Underwater Basket Weaving'] }));
    const saved = ProfileStrict.parse(await res.json());
    expect(saved.skills).toEqual(['React', 'Python', 'Underwater Basket Weaving']);
  });

  it('replaces the profile on a second save', async () => {
    await put('user_a', input());
    h.clock.now = new Date('2026-12-02T09:00:00.000Z');
    await put('user_a', input({ skills: ['Go'], remoteOk: false }));
    expect(await get('user_a')).toMatchObject({ skills: ['Go'], remoteOk: false, updatedAt: '2026-12-02T09:00:00.000Z' });
  });

  it('validates the body', async () => {
    const res = await put('user_a', { ...input(), levels: ['SENIOR'] });
    expect(res.status).toBe(400);
    expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('VALIDATION');
  });

  it('keeps profiles separate per user', async () => {
    await put('user_a', input());
    expect(await get('user_b')).toBeNull();
    expect((await h.request('DELETE', '/v1/profile', { user: 'user_b' })).status).toBe(204);
    expect(await get('user_a')).not.toBeNull();
  });

  it('deletes a profile', async () => {
    await put('user_a', input());
    expect((await h.request('DELETE', '/v1/profile', { user: 'user_a' })).status).toBe(204);
    expect(await get('user_a')).toBeNull();
    expect((await h.request('DELETE', '/v1/profile', { user: 'user_a' })).status).toBe(204);
  });
});
