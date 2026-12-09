import { createSaleSchema, saleKindQuerySchema, saleListQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { SaleController } from './sale.controller';

const idParams = z.object({ id: z.uuid() });

export function saleRoutes({ controller, authenticate }: { controller: SaleController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('sale.read');
  const write = authorize('sale.create');
  router.get('/', read, validateQuery(saleListQuerySchema), controller.list);
  router.post('/', write, validateBody(createSaleSchema), controller.create);
  router.get('/next-invoice', read, validateQuery(saleKindQuerySchema), controller.nextInvoice);
  router.get('/summary', read, controller.summary);
  router.get('/:id', read, validateParams(idParams), controller.getById);
  router.put('/:id', write, validateParams(idParams), validateBody(createSaleSchema), controller.updateOrder);
  router.post('/:id/resume', write, validateParams(idParams), controller.resume);
  router.post('/:id/deliver', write, validateParams(idParams), controller.deliver);
  return router;
}
