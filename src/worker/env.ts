import type { D1Database, KVNamespace } from '@cloudflare/workers-types';

export interface Env {
  DB: D1Database;
  RATE_LIMIT: KVNamespace;
  CLERK_JWKS_URL: string;
  CLERK_ISSUER: string;
  ALLOWED_ORIGINS: string;
  MICROLINK_API_KEY?: string;
  INGEST_SECRET?: string;
}

export interface AppEnv {
  Bindings: Env;
  Variables: {
    userId: string;
    now: () => Date;
  };
}

export function allowedOrigins(env: Env): string[] {
  return (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}
