import { createTargetSchema, targetIdParams, targetListQuerySchema, updateTargetSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { TargetController } from './target.controller';

export function targetRoutes({ controller, authenticate }: { controller: TargetController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('target.read');
  const write = authorize('target.write');
  router.get('/', read, validateQuery(targetListQuerySchema), controller.list);
  router.post('/', write, validateBody(createTargetSchema), controller.create);
  router.patch('/:id', write, validateParams(targetIdParams), validateBody(updateTargetSchema), controller.update);
  return router;
}
