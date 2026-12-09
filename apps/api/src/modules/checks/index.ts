import type { Database } from '../../db/client';
import type { BankService } from '../banks';
import type { UserService } from '../users';
import { DrizzleCheckEntryRepository } from './check-entry.repository';
import { CheckEntryController, PendingCheckController } from './check.controller';
import { CheckService } from './check.service';
import { DrizzlePendingCheckRepository } from './pending-check.repository';

export { checkEntryRoutes, pendingCheckRoutes } from './check.routes';
export { CheckService } from './check.service';

export const createCheckService = (deps: { db: Database; banks: BankService; users: UserService }) =>
  new CheckService({ ...deps, pending: new DrizzlePendingCheckRepository(deps.db), entries: new DrizzleCheckEntryRepository(deps.db) });

export const createPendingCheckController = (service: CheckService) => new PendingCheckController(service);
export const createCheckEntryControllers = (service: CheckService) => ({
  receives: new CheckEntryController(service, 'receive'),
  payments: new CheckEntryController(service, 'payment'),
});
