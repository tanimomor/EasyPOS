import { createDiscountSchema, paginationQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import type { DiscountController } from './discount.controller';

export function discountRoutes({ controller, authenticate }: { controller: DiscountController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', authorize('product.read'), validateQuery(paginationQuerySchema), controller.list);
  router.get('/next-ref', authorize('product.read'), controller.nextRef);
  router.post('/', authorize('product.write'), validateBody(createDiscountSchema), controller.create);
  return router;
}
