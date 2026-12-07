import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/** Checks the body against a DTO schema. A bad body goes to the error handler as a 400. */
export const validateBody =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    try {
      req.body = schema.parse(req.body ?? {});
      next();
    } catch (err) {
      next(err);
    }
  };

/** Checks the query string; the result is in `res.locals.query`. */
export const validateQuery =
  (schema: ZodType): RequestHandler =>
  (req, res, next) => {
    try {
      res.locals.query = schema.parse(req.query);
      next();
    } catch (err) {
      next(err);
    }
  };

/** Checks `:id` style parts of the path; the result is in `res.locals.params`. */
export const validateParams =
  (schema: ZodType): RequestHandler =>
  (req, res, next) => {
    try {
      res.locals.params = schema.parse(req.params);
      next();
    } catch (err) {
      next(err);
    }
  };
