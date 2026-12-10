import { createUtilityDocSchema, utilityDocIdParams, utilityDocListQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { UtilityDocController } from './utility-doc.controller';

export function utilityDocRoutes({ controller, authenticate }: { controller: UtilityDocController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('stock.read');
  const write = authorize('stock.write');
  router.get('/', read, validateQuery(utilityDocListQuerySchema), controller.list);
  router.post('/', write, validateBody(createUtilityDocSchema), controller.create);
  router.delete('/:id', write, validateParams(utilityDocIdParams), controller.remove);
  return router;
}
