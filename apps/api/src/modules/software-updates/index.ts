import type { Database } from '../../db/client';
import type { SettingService } from '../settings';
import { SoftwareUpdateController } from './software-update.controller';
import { DrizzleSoftwareUpdateRepository } from './software-update.repository';
import { SoftwareUpdateService } from './software-update.service';

export { softwareUpdateRoutes } from './software-update.routes';
export { SoftwareUpdateService } from './software-update.service';

export const createSoftwareUpdateService = (deps: { db: Database; settings: SettingService }) =>
  new SoftwareUpdateService({ repository: new DrizzleSoftwareUpdateRepository(deps.db), settings: deps.settings });
export const createSoftwareUpdateController = (service: SoftwareUpdateService) => new SoftwareUpdateController(service);
