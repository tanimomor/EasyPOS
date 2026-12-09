import {
  accountItemIdParams,
  accountItemListQuerySchema,
  cashAdjustmentListQuerySchema,
  cashTransferListQuerySchema,
  createAccountItemSchema,
  createCashAdjustmentSchema,
  createCashTransferSchema,
  createItemWiseSchema,
  createOtherBillSchema,
  createVoucherSchema,
  itemWiseListQuerySchema,
  otherBillListQuerySchema,
  updateAccountItemSchema,
  voucherIdParams,
  voucherListQuerySchema,
} from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { AccountItemController, CashAdjustmentController, CashTransferController, ItemWiseController, OtherBillController, VoucherController } from './account.controller';

const read = () => authorize('expense.write');
const write = () => authorize('expense.write');

export function accountItemRoutes({ controller, authenticate }: { controller: AccountItemController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(accountItemListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createAccountItemSchema), controller.create);
  router.patch('/:id', write(), validateParams(accountItemIdParams), validateBody(updateAccountItemSchema), controller.update);
  router.delete('/:id', write(), validateParams(accountItemIdParams), controller.remove);
  return router;
}

export function voucherRoutes({ controller, authenticate }: { controller: VoucherController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(voucherListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createVoucherSchema), controller.create);
  router.delete('/:id', write(), validateParams(voucherIdParams), controller.remove);
  return router;
}

export function itemWiseRoutes({ controller, authenticate }: { controller: ItemWiseController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(itemWiseListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createItemWiseSchema), controller.create);
  router.delete('/:id', write(), validateParams(voucherIdParams), controller.remove);
  return router;
}

export function otherBillRoutes({ controller, authenticate }: { controller: OtherBillController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(otherBillListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createOtherBillSchema), controller.create);
  return router;
}

export function cashTransferRoutes({ controller, authenticate }: { controller: CashTransferController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(cashTransferListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createCashTransferSchema), controller.create);
  router.delete('/:id', write(), validateParams(voucherIdParams), controller.remove);
  return router;
}

export function cashAdjustmentRoutes({ controller, authenticate }: { controller: CashAdjustmentController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(cashAdjustmentListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createCashAdjustmentSchema), controller.create);
  router.delete('/:id', write(), validateParams(voucherIdParams), controller.remove);
  return router;
}
