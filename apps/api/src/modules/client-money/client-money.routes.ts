import { clientMoneyListQuerySchema, createClientMoneySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import type { ClientMoneyController } from './client-money.controller';

export function clientMoneyRoutes({ controller, authenticate }: { controller: ClientMoneyController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', authorize('customer.read'), validateQuery(clientMoneyListQuerySchema), controller.list);
  router.get('/next-invoice', authorize('customer.read'), controller.nextInvoice);
  router.post('/', authorize('customer.write'), validateBody(createClientMoneySchema), controller.create);
  return router;
}
