import { createTransferSchema, transferListQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateQuery } from '../../middleware/validate';
import type { TransferController } from './transfer.controller';

export function transferRoutes({ controller, authenticate }: { controller: TransferController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', authorize('stock.read'), validateQuery(transferListQuerySchema), controller.list);
  router.get('/next-invoice', authorize('stock.read'), controller.nextInvoice);
  router.post('/', authorize('stock.write'), validateBody(createTransferSchema), controller.create);
  return router;
}
