import type { Database } from '../../db/client';
import type { UserService } from '../users';
import { TicketController } from './ticket.controller';
import { DrizzleTicketRepository } from './ticket.repository';
import { TicketService } from './ticket.service';

export { ticketRoutes } from './ticket.routes';
export { TicketService } from './ticket.service';

export const createTicketService = (deps: { db: Database; users: UserService }) => new TicketService({ ...deps, repository: new DrizzleTicketRepository(deps.db) });
export const createTicketController = (service: TicketService) => new TicketController(service);
