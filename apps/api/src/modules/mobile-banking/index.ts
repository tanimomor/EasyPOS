import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { SettingService } from '../settings';
import type { UserService } from '../users';
import { DrizzleMbEntryRepository } from './mb-entry.repository';
import { DrizzleMbPersonRepository } from './mb-person.repository';
import { DrizzleMbServiceRepository } from './mb-service.repository';
import { MbEntryController, MbPersonController, MbServiceController, MbSettingsController } from './mobile-banking.controller';
import { MobileBankingService } from './mobile-banking.service';

export { mbEntryRoutes, mbPersonRoutes, mbServiceRoutes, mbSettingsRoutes } from './mobile-banking.routes';
export { MobileBankingService } from './mobile-banking.service';

export const createMobileBankingService = (deps: { db: Database; settings: SettingService; users: UserService; clock: Clock }) =>
  new MobileBankingService({ ...deps, services: new DrizzleMbServiceRepository(deps.db), entries: new DrizzleMbEntryRepository(deps.db), people: new DrizzleMbPersonRepository(deps.db) });

export const createMbServiceController = (service: MobileBankingService) => new MbServiceController(service);
export const createMbEntryController = (service: MobileBankingService) => new MbEntryController(service);
export const createMbPersonController = (service: MobileBankingService) => new MbPersonController(service);
export const createMbSettingsController = (service: MobileBankingService) => new MbSettingsController(service);
