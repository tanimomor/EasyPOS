import { createWarrantyBatchSchema, updateWarrantySchema, warrantyIdParams, warrantyListQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { WarrantyController } from './warranty.controller';

export function warrantyRoutes({ controller, authenticate }: { controller: WarrantyController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('customer.read');
  const write = authorize('customer.write');
  router.get('/', read, validateQuery(warrantyListQuerySchema), controller.list);
  router.post('/', write, validateBody(createWarrantyBatchSchema), controller.create);
  router.patch('/:id', write, validateParams(warrantyIdParams), validateBody(updateWarrantySchema), controller.update);
  return router;
}
