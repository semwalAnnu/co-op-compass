import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { allowedOrigins, type AppEnv } from './env';
import { auth, type JwksResolver } from './middleware/auth';
import { handleError, handleNotFound } from './middleware/errors';
import { requestLog } from './middleware/logger';
import { rateLimit } from './middleware/rateLimit';
import { applications } from './routes/applications';
import { events } from './routes/events';
import { extract } from './routes/extract';

export interface AppDeps {
  getJwks?: JwksResolver;
  now?: () => Date;
  log?: (line: string) => void;
  limits?: { general: number; extract: number };
  extractTimeoutMs?: number;
}

export function createApp(deps: AppDeps = {}) {
  const now = deps.now ?? (() => new Date());
  const limits = deps.limits ?? { general: 120, extract: 20 };
  const app = new Hono<AppEnv>();

  app.onError(handleError);
  app.notFound(handleNotFound);

  app.use('*', requestLog(deps.log ?? console.log));
  app.use(
    '*',
    cors({
      origin: (origin, c) => (allowedOrigins(c.env).includes(origin) ? origin : null),
      allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type'],
      exposeHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After'],
      maxAge: 600,
    }),
  );
  app.use('*', async (c, next) => {
    c.set('now', now);
    await next();
  });

  app.get('/health', (c) => c.json({ status: 'ok' }));

  app.use('/v1/*', auth(deps.getJwks));
  app.use(
    '/v1/*',
    rateLimit((path) =>
      path === '/v1/extract' ? { scope: 'extract', limit: limits.extract } : { scope: 'api', limit: limits.general },
    ),
  );

  app.route('/v1/applications', applications);
  app.route('/v1/events', events);
  app.route('/v1/extract', extract({ timeoutMs: deps.extractTimeoutMs }));

  return app;
}

export default createApp();
