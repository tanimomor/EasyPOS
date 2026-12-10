import {
  createMbEntrySchema,
  createMbPersonSchema,
  createMbServiceSchema,
  mbEntryIdParams,
  mbEntryListQuerySchema,
  mbPersonIdParams,
  mbPersonListQuerySchema,
  mbServiceIdParams,
  mbSettingsSchema,
  updateMbServiceSchema,
} from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { MbEntryController, MbPersonController, MbServiceController, MbSettingsController } from './mobile-banking.controller';

const read = () => authorize('bank.read');
const write = () => authorize('bank.write');

export function mbServiceRoutes({ controller, authenticate }: { controller: MbServiceController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), controller.list);
  router.post('/', write(), validateBody(createMbServiceSchema), controller.create);
  router.patch('/:id', write(), validateParams(mbServiceIdParams), validateBody(updateMbServiceSchema), controller.update);
  return router;
}

export function mbEntryRoutes({ controller, authenticate }: { controller: MbEntryController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(mbEntryListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createMbEntrySchema), controller.create);
  router.delete('/:id', write(), validateParams(mbEntryIdParams), controller.remove);
  return router;
}

export function mbPersonRoutes({ controller, authenticate }: { controller: MbPersonController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(mbPersonListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createMbPersonSchema), controller.create);
  router.delete('/:id', write(), validateParams(mbPersonIdParams), controller.remove);
  return router;
}

export function mbSettingsRoutes({ controller, authenticate }: { controller: MbSettingsController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), controller.get);
  router.put('/', write(), validateBody(mbSettingsSchema), controller.save);
  return router;
}
