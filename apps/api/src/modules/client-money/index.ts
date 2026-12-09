import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { ClientService } from '../clients';
import type { UserService } from '../users';
import { ClientMoneyController } from './client-money.controller';
import { DrizzleClientMoneyRepository } from './client-money.repository';
import { ClientMoneyService } from './client-money.service';

export { clientMoneyRoutes } from './client-money.routes';

export const createClientMoneyService = (deps: { db: Database; clients: ClientService; users: UserService; clock: Clock }) => new ClientMoneyService({ ...deps, repository: new DrizzleClientMoneyRepository(deps.db) });
export const createClientMoneyControllers = (service: ClientMoneyService) => ({ payments: new ClientMoneyController(service, 'payment'), receives: new ClientMoneyController(service, 'receive') });
