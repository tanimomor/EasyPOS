import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { UserService } from '../users';
import { ClientController } from './client.controller';
import { DrizzleClientRepository } from './client.repository';
import { ClientService } from './client.service';

export { clientRoutes } from './client.routes';
export { ClientService } from './client.service';

export const createClientService = (deps: { db: Database; users: UserService; clock: Clock }) => new ClientService({ ...deps, repository: new DrizzleClientRepository(deps.db) });
export const createClientController = (service: ClientService) => new ClientController(service);
