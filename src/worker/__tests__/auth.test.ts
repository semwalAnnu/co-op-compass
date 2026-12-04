// @vitest-environment node
import { generateKeyPair } from 'jose';
import { describe, it, expect, beforeEach } from 'vitest';
import { ErrorBodySchema } from '../../shared/contract';
import { createHarness, signToken } from './helpers/harness';

describe('auth', () => {
  let h: Awaited<ReturnType<typeof createHarness>>;

  beforeEach(async () => {
    h = await createHarness();
  });

  async function expectUnauthorized(res: Response) {
    expect(res.status).toBe(401);
    const body = ErrorBodySchema.parse(await res.json());
    expect(body.error.code).toBe('UNAUTHORIZED');
  }

  it('serves /health without a token', async () => {
    const res = await h.request('GET', '/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('rejects a request with no Authorization header', async () => {
    await expectUnauthorized(await h.request('GET', '/v1/applications'));
  });

  it('rejects a non-bearer Authorization header', async () => {
    await expectUnauthorized(
      await h.request('GET', '/v1/applications', { headers: { Authorization: 'Basic abc' } }),
    );
  });

  it('rejects a malformed token', async () => {
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token: 'not.a.jwt' }));
  });

  it('rejects a token signed by an unknown key', async () => {
    const other = await generateKeyPair('RS256');
    const token = await signToken('user_a', { privateKey: other.privateKey });
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token }));
  });

  it('rejects a token from the wrong issuer', async () => {
    const token = await signToken('user_a', { issuer: 'https://evil.example.test' });
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token }));
  });

  it('rejects an expired token', async () => {
    const token = await signToken('user_a', { expiresIn: '-1m' });
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token }));
  });

  it('rejects a token whose azp is not an allowed origin', async () => {
    const token = await signToken('user_a', { claims: { azp: 'https://evil.example.test' } });
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token }));
  });

  it('rejects a token without a subject', async () => {
    const token = await signToken(null);
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token }));
  });

  it('accepts a valid token', async () => {
    const res = await h.request('GET', '/v1/applications', { user: 'user_a' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });

  it('rejects a token with no azp claim', async () => {
    const token = await signToken('user_a', { claims: { azp: undefined } });
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token }));
  });

  it('rejects a token with no expiry', async () => {
    const token = await signToken('user_a', { expiresIn: null });
    await expectUnauthorized(await h.request('GET', '/v1/applications', { token }));
  });

  it('fails closed when the issuer is not configured', async () => {
    h.env.CLERK_ISSUER = '';
    const res = await h.request('GET', '/v1/applications', { user: 'user_a' });
    expect(res.status).toBe(500);
    expect(ErrorBodySchema.parse(await res.json()).error.code).toBe('INTERNAL');
  });
});
