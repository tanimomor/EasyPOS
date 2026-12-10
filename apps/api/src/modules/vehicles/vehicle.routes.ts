import {
  collectIdParams,
  collectListQuerySchema,
  createCollectSchema,
  createDowntimeSchema,
  createDriverSchema,
  createServiceExpenseSchema,
  createVehicleSchema,
  downtimeIdParams,
  downtimeListQuerySchema,
  driverIdParams,
  driverListQuerySchema,
  serviceExpenseListQuerySchema,
  updateCollectSchema,
  updateDowntimeSchema,
  updateDriverSchema,
  updateVehicleSchema,
  vehicleIdParams,
  vehicleListQuerySchema,
} from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { CollectController, DowntimeController, DriverController, ServiceExpenseController, VehicleController } from './vehicle.controller';

const read = () => authorize('vehicle.read');
const write = () => authorize('vehicle.write');

export function vehicleRoutes({ controller, authenticate }: { controller: VehicleController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(vehicleListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createVehicleSchema), controller.create);
  router.patch('/:id', write(), validateParams(vehicleIdParams), validateBody(updateVehicleSchema), controller.update);
  router.delete('/:id', write(), validateParams(vehicleIdParams), controller.remove);
  return router;
}

export function driverRoutes({ controller, authenticate }: { controller: DriverController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(driverListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createDriverSchema), controller.create);
  router.patch('/:id', write(), validateParams(driverIdParams), validateBody(updateDriverSchema), controller.update);
  router.delete('/:id', write(), validateParams(driverIdParams), controller.remove);
  return router;
}

export function collectRoutes({ controller, authenticate }: { controller: CollectController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(collectListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createCollectSchema), controller.create);
  router.patch('/:id', write(), validateParams(collectIdParams), validateBody(updateCollectSchema), controller.update);
  return router;
}

export function serviceExpenseRoutes({ controller, authenticate }: { controller: ServiceExpenseController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(serviceExpenseListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createServiceExpenseSchema), controller.create);
  router.delete('/:id', write(), validateParams(collectIdParams), controller.remove);
  return router;
}

export function downtimeRoutes({ controller, authenticate }: { controller: DowntimeController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(downtimeListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createDowntimeSchema), controller.create);
  router.patch('/:id', write(), validateParams(downtimeIdParams), validateBody(updateDowntimeSchema), controller.update);
  router.delete('/:id', write(), validateParams(downtimeIdParams), controller.remove);
  return router;
}
