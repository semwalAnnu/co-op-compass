import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type JWTPayload } from 'jose';
import { createApp, type AppDeps } from '../../index';
import type { Env } from '../../env';
import { createMockKV } from '../kv-mock';
import { createD1 } from './d1';

export const ISSUER = 'https://clerk.example.test';
export const ORIGIN = 'http://localhost:3000';

type KeyPair = Awaited<ReturnType<typeof generateKeyPair>>;
let keysPromise: Promise<{ pair: KeyPair; jwks: ReturnType<typeof createLocalJWKSet> }> | null = null;

function keys() {
  keysPromise ??= (async () => {
    const pair = await generateKeyPair('RS256', { extractable: true });
    const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'test-key', alg: 'RS256' };
    return { pair, jwks: createLocalJWKSet({ keys: [jwk] }) };
  })();
  return keysPromise;
}

export async function signToken(
  sub: string | null,
  options: { issuer?: string; claims?: JWTPayload; expiresIn?: string | null; privateKey?: CryptoKey } = {},
) {
  const { pair } = await keys();
  const jwt = new SignJWT({ azp: ORIGIN, ...options.claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setIssuer(options.issuer ?? ISSUER)
    .setIssuedAt();
  if (options.expiresIn !== null) jwt.setExpirationTime(options.expiresIn ?? '5m');
  if (sub) jwt.setSubject(sub);
  return jwt.sign(options.privateKey ?? pair.privateKey);
}

interface RequestOptions {
  user?: string;
  token?: string;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
}

export async function createHarness(deps: Omit<AppDeps, 'getJwks'> = {}) {
  const { jwks } = await keys();
  const { db, raw } = createD1();
  const kv = createMockKV();
  const clock = { now: new Date() };

  const env: Env = {
    DB: db,
    RATE_LIMIT: kv,
    CLERK_JWKS_URL: `${ISSUER}/.well-known/jwks.json`,
    CLERK_ISSUER: ISSUER,
    ALLOWED_ORIGINS: `${ORIGIN},https://co-op-compass.example.com`,
  };

  const app = createApp({ getJwks: () => jwks, now: () => clock.now, log: () => {}, ...deps });

  async function request(method: string, path: string, opts: RequestOptions = {}) {
    const headers: Record<string, string> = { ...opts.headers };
    const token = opts.token ?? (opts.user ? await signToken(opts.user) : undefined);
    if (token) headers.Authorization = `Bearer ${token}`;
    let body: string | undefined = opts.rawBody;
    if (opts.body !== undefined) {
      body = JSON.stringify(opts.body);
      headers['Content-Type'] = 'application/json';
    } else if (opts.rawBody !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    return app.request(path, { method, headers, body }, env);
  }

  return { app, env, db, raw, kv, clock, request };
}
