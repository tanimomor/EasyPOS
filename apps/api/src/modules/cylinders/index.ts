import type { Database } from '../../db/client';
import type { SettingService } from '../settings';
import type { UserService } from '../users';
import { CylinderSetupController, CylinderTestController } from './cylinder.controller';
import { DrizzleCylinderTestRepository } from './cylinder.repository';
import { CylinderService } from './cylinder.service';

export { cylinderSetupRoutes, cylinderTestRoutes } from './cylinder.routes';
export { CylinderService } from './cylinder.service';

export const createCylinderService = (deps: { db: Database; settings: SettingService; users: UserService }) =>
  new CylinderService({
    ...deps,
    repository: new DrizzleCylinderTestRepository(deps.db),
  });

export const createCylinderSetupController = (service: CylinderService) => new CylinderSetupController(service);
export const createCylinderTestController = (service: CylinderService) => new CylinderTestController(service);
