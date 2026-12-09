import { createStockAuditSchema, stockAuditIdParams, stockAuditListQuerySchema, updateStockAuditSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { StockAuditController } from './stock-audit.controller';

export function stockAuditRoutes({ controller, authenticate }: { controller: StockAuditController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('stock.read');
  const write = authorize('stock.write');

  router.get('/', read, validateQuery(stockAuditListQuerySchema), controller.list);
  router.post('/', write, validateBody(createStockAuditSchema), controller.create);
  router.patch('/:id', write, validateParams(stockAuditIdParams), validateBody(updateStockAuditSchema), controller.update);
  router.delete('/:id', write, validateParams(stockAuditIdParams), controller.remove);
  return router;
}
