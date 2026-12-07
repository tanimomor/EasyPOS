import { changeImeiSchema, searchPageQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { ImeiController } from './imei.controller';

export function imeiRoutes({ controller, authenticate }: { controller: ImeiController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', authorize('product.read'), validateQuery(searchPageQuerySchema), controller.list);
  router.patch('/:id', authorize('product.write'), validateParams(z.object({ id: z.uuid() })), validateBody(changeImeiSchema), controller.change);
  return router;
}
