import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';
import type { Logger } from '../lib/logger';

export const notFoundHandler: RequestHandler = (_req, _res, next) => next(new AppError(404, 'route_not_found', 'No such route'));

/** PostgreSQL says 23505 when a unique key is broken. */
const isUniqueViolation = (err: unknown): boolean => {
  const code = (err as { code?: string; cause?: { code?: string } } | null);
  return code?.code === '23505' || code?.cause?.code === '23505';
};

/** Every error leaves the API as `{ error: { code, message, details } }`. */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err, _req, res, _next) => {
    let status = 500;
    let body: { code: string; message: string; details?: unknown } = { code: 'internal', message: 'Something went wrong' };

    if (err instanceof AppError) {
      status = err.status;
      body = { code: err.code, message: err.message, details: err.details };
    } else if (err instanceof ZodError) {
      status = 400;
      body = {
        code: 'validation_error',
        message: 'Some fields are not valid',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      };
    } else if ((err as { type?: string } | null)?.type === 'entity.parse.failed') {
      status = 400;
      body = { code: 'invalid_json', message: 'The request body is not valid JSON' };
    } else if ((err as { type?: string } | null)?.type === 'entity.too.large') {
      status = 413;
      body = { code: 'too_large', message: 'The file is too big' };
    } else if (isUniqueViolation(err)) {
      status = 409;
      body = { code: 'duplicate', message: 'A record with these details already exists' };
    } else {
      logger.error({ err }, 'unhandled error');
    }
    res.status(status).json({ error: body });
  };
}
