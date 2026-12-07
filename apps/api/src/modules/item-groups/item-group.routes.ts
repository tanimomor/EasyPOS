import { createItemGroupSchema, itemGroupListQuerySchema, renameItemGroupSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { ItemGroupController } from './item-group.controller';

const idParams = z.object({ id: z.uuid() });

export function itemGroupRoutes({ controller, authenticate }: { controller: ItemGroupController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', authorize('product.read'), validateQuery(itemGroupListQuerySchema), controller.list);
  router.post('/', authorize('product.write'), validateBody(createItemGroupSchema), controller.create);
  router.patch('/:id', authorize('product.write'), validateParams(idParams), validateBody(renameItemGroupSchema), controller.rename);
  router.delete('/:id', authorize('product.write'), validateParams(idParams), controller.remove);
  return router;
}
