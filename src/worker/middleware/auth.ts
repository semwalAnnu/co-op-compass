import { createMiddleware } from 'hono/factory';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { allowedOrigins, type AppEnv, type Env } from '../env';
import { ApiError } from './errors';

export type JwksResolver = (env: Env) => JWTVerifyGetKey;

const remoteSets = new Map<string, JWTVerifyGetKey>();

// jose caches keys inside each remote set, so keep one per URL for the isolate's lifetime.
export const remoteJwks: JwksResolver = (env) => {
  let set = remoteSets.get(env.CLERK_JWKS_URL);
  if (!set) {
    set = createRemoteJWKSet(new URL(env.CLERK_JWKS_URL));
    remoteSets.set(env.CLERK_JWKS_URL, set);
  }
  return set;
};

const unauthorized = (message = 'Missing or invalid session token') =>
  new ApiError(401, 'UNAUTHORIZED', message);

export function auth(getJwks: JwksResolver = remoteJwks) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const { CLERK_ISSUER, CLERK_JWKS_URL } = c.env;
    if (!CLERK_ISSUER || !CLERK_JWKS_URL) {
      throw new ApiError(500, 'INTERNAL', 'Auth is not configured');
    }

    const header = c.req.header('Authorization') ?? '';
    const match = /^Bearer\s+(\S+)$/i.exec(header);
    if (!match) throw unauthorized();

    let payload;
    try {
      ({ payload } = await jwtVerify(match[1], getJwks(c.env), {
        issuer: CLERK_ISSUER,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'sub'],
        clockTolerance: 5,
      }));
    } catch {
      throw unauthorized();
    }

    const { azp } = payload;
    if (typeof azp !== 'string' || !allowedOrigins(c.env).includes(azp)) {
      throw unauthorized();
    }
    if (!payload.sub) throw unauthorized();

    c.set('userId', payload.sub);
    await next();
  });
}
