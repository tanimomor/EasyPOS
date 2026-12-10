import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { UserService } from '../users';
import { DrizzleCollectRepository } from './collect.repository';
import { DrizzleDowntimeRepository } from './downtime.repository';
import { DrizzleDriverRepository } from './driver.repository';
import { DrizzleServiceExpenseRepository } from './service-expense.repository';
import { CollectController, DowntimeController, DriverController, ServiceExpenseController, VehicleController } from './vehicle.controller';
import { DrizzleVehicleRepository } from './vehicle.repository';
import { VehicleService } from './vehicle.service';

export { collectRoutes, downtimeRoutes, driverRoutes, serviceExpenseRoutes, vehicleRoutes } from './vehicle.routes';
export { VehicleService } from './vehicle.service';

export const createVehicleService = (deps: { db: Database; users: UserService; clock: Clock }) =>
  new VehicleService({
    ...deps,
    vehicles: new DrizzleVehicleRepository(deps.db),
    drivers: new DrizzleDriverRepository(deps.db),
    collects: new DrizzleCollectRepository(deps.db),
    serviceExpenses: new DrizzleServiceExpenseRepository(deps.db),
    downtimes: new DrizzleDowntimeRepository(deps.db),
  });

export const createVehicleController = (service: VehicleService) => new VehicleController(service);
export const createDriverController = (service: VehicleService) => new DriverController(service);
export const createCollectController = (service: VehicleService) => new CollectController(service);
export const createServiceExpenseController = (service: VehicleService) => new ServiceExpenseController(service);
export const createDowntimeController = (service: VehicleService) => new DowntimeController(service);
