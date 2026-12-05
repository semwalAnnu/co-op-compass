import type { Context, ErrorHandler, NotFoundHandler, ValidationTargets } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { zValidator } from '@hono/zod-validator';
import type { ZodSchema } from 'zod';
import type { ErrorBody } from '../../shared/contract';

export type ErrorCode = 'UNAUTHORIZED' | 'NOT_FOUND' | 'VALIDATION' | 'RATE_LIMITED' | 'UNAVAILABLE' | 'INTERNAL';

export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Resource') => new ApiError(404, 'NOT_FOUND', `${what} not found`);

export function errorJson(c: Context, status: ContentfulStatusCode, code: ErrorCode, message: string, details?: unknown) {
  const body: ErrorBody = { error: { code, message, ...(details === undefined ? {} : { details }) } };
  return c.json(body, status);
}

export const handleError: ErrorHandler = (err, c) => {
  if (err instanceof ApiError) return errorJson(c, err.status, err.code, err.message, err.details);
  if (err instanceof HTTPException && err.status < 500) {
    const code: ErrorCode = err.status === 401 ? 'UNAUTHORIZED' : err.status === 404 ? 'NOT_FOUND' : 'VALIDATION';
    return errorJson(c, err.status as ContentfulStatusCode, code, err.message || 'Bad request');
  }
  console.error(
    JSON.stringify({
      level: 'error',
      msg: 'unhandled',
      method: c.req.method,
      path: c.req.path,
      error: String(err),
      stack: err instanceof Error ? err.stack : undefined,
    }),
  );
  return errorJson(c, 500, 'INTERNAL', 'Something went wrong');
};

export const handleNotFound: NotFoundHandler = (c) => errorJson(c, 404, 'NOT_FOUND', 'Route not found');

export function validate<T extends ZodSchema, Target extends keyof ValidationTargets>(target: Target, schema: T) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      throw new ApiError(400, 'VALIDATION', 'Invalid request', result.error.flatten());
    }
  });
}
