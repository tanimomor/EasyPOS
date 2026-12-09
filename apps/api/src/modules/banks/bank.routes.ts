import { bankEntryListQuerySchema, bankIdParams, bankListQuerySchema, createBankEntrySchema, createBankSchema, updateBankSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { BankAccountController, BankEntryController } from './bank.controller';

export function bankAccountRoutes({ controller, authenticate }: { controller: BankAccountController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('bank.read');
  const write = authorize('bank.write');
  router.get('/', read, validateQuery(bankListQuerySchema), controller.list);
  router.post('/', write, validateBody(createBankSchema), controller.create);
  router.patch('/:id', write, validateParams(bankIdParams), validateBody(updateBankSchema), controller.update);
  return router;
}

export function bankEntryRoutes({ controller, authenticate }: { controller: BankEntryController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('bank.read');
  const write = authorize('bank.write');
  router.get('/', read, validateQuery(bankEntryListQuerySchema), controller.list);
  router.get('/next-invoice', read, controller.nextInvoice);
  router.post('/', write, validateBody(createBankEntrySchema), controller.create);
  return router;
}
