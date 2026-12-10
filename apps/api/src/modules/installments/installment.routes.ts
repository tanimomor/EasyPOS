import { createInstallmentSchema, installmentIdParams, installmentListQuerySchema, updateInstallmentSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { InstallmentController } from './installment.controller';

export function installmentRoutes({ controller, authenticate }: { controller: InstallmentController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('customer.read');
  const write = authorize('customer.write');
  router.get('/', read, validateQuery(installmentListQuerySchema), controller.list);
  router.post('/', write, validateBody(createInstallmentSchema), controller.create);
  router.patch('/:id', write, validateParams(installmentIdParams), validateBody(updateInstallmentSchema), controller.update);
  return router;
}
