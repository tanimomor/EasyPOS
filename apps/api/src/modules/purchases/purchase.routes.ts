import { createPurchaseSchema, purchaseKindQuerySchema, purchaseListQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { PurchaseController } from './purchase.controller';

const idParams = z.object({ id: z.uuid() });

export function purchaseRoutes({ controller, authenticate }: { controller: PurchaseController; authenticate: RequestHandler }): Router {
  const router = Router();
  // What the shop pays its suppliers is not for the counter, so reading needs the same permission as writing.
  router.use(authenticate, tenant, authorize('purchase.write'));
  router.get('/', validateQuery(purchaseListQuerySchema), controller.list);
  router.post('/', validateBody(createPurchaseSchema), controller.create);
  router.get('/next-invoice', validateQuery(purchaseKindQuerySchema), controller.nextInvoice);
  router.get('/summary', controller.summary);
  router.get('/:id', validateParams(idParams), controller.getById);
  return router;
}
