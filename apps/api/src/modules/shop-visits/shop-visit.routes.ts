import { createShopVisitSchema, shopVisitIdParams, shopVisitListQuerySchema, updateShopVisitSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { ShopVisitController } from './shop-visit.controller';

export function shopVisitRoutes({ controller, authenticate }: { controller: ShopVisitController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('customer.read');
  const write = authorize('customer.write');

  router.get('/', read, validateQuery(shopVisitListQuerySchema), controller.list);
  router.post('/', write, validateBody(createShopVisitSchema), controller.create);
  router.patch('/:id', write, validateParams(shopVisitIdParams), validateBody(updateShopVisitSchema), controller.update);
  router.delete('/:id', write, validateParams(shopVisitIdParams), controller.remove);
  return router;
}
