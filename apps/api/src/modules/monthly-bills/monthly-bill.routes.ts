import {
  billingListQuerySchema,
  billItemIdParams,
  billItemListQuerySchema,
  billSettingListQuerySchema,
  createBillingSchema,
  createBillItemSchema,
  createBillSettingSchema,
  updateBillItemSchema,
} from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { BillingController, BillItemController, BillSettingController } from './monthly-bill.controller';

export function billItemRoutes({ controller, authenticate }: { controller: BillItemController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('customer.read');
  const write = authorize('customer.write');
  router.get('/', read, validateQuery(billItemListQuerySchema), controller.list);
  router.post('/', write, validateBody(createBillItemSchema), controller.create);
  router.patch('/:id', write, validateParams(billItemIdParams), validateBody(updateBillItemSchema), controller.update);
  return router;
}

export function billingRoutes({ controller, authenticate }: { controller: BillingController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('customer.read');
  const write = authorize('customer.write');
  router.get('/', read, validateQuery(billingListQuerySchema), controller.list);
  router.post('/', write, validateBody(createBillingSchema), controller.create);
  return router;
}

export function billSettingRoutes({ controller, authenticate }: { controller: BillSettingController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('customer.read');
  const write = authorize('customer.write');
  router.get('/', read, validateQuery(billSettingListQuerySchema), controller.list);
  router.post('/', write, validateBody(createBillSettingSchema), controller.create);
  return router;
}
