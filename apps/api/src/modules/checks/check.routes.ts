import { checkEntryIdParams, checkEntryListQuerySchema, createCheckEntrySchema, createPendingCheckSchema, pendingCheckIdParams, pendingCheckListQuerySchema, updateCheckEntrySchema, updatePendingCheckSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { CheckEntryController, PendingCheckController } from './check.controller';

export function pendingCheckRoutes({ controller, authenticate }: { controller: PendingCheckController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('bank.read');
  const write = authorize('bank.write');
  router.get('/', read, validateQuery(pendingCheckListQuerySchema), controller.list);
  router.post('/', write, validateBody(createPendingCheckSchema), controller.create);
  router.patch('/:id', write, validateParams(pendingCheckIdParams), validateBody(updatePendingCheckSchema), controller.update);
  router.delete('/:id', write, validateParams(pendingCheckIdParams), controller.remove);
  return router;
}

export function checkEntryRoutes({ controller, authenticate }: { controller: CheckEntryController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('bank.read');
  const write = authorize('bank.write');
  router.get('/', read, validateQuery(checkEntryListQuerySchema), controller.list);
  router.post('/', write, validateBody(createCheckEntrySchema), controller.create);
  router.patch('/:id', write, validateParams(checkEntryIdParams), validateBody(updateCheckEntrySchema), controller.update);
  return router;
}
