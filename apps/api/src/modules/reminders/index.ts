import type { Database } from '../../db/client';
import type { UserService } from '../users';
import { ReminderController } from './reminder.controller';
import { DrizzleReminderRepository } from './reminder.repository';
import { ReminderService } from './reminder.service';

export { reminderRoutes } from './reminder.routes';
export { ReminderService } from './reminder.service';

export const createReminderService = (deps: { db: Database; users: UserService }) => new ReminderService({ ...deps, repository: new DrizzleReminderRepository(deps.db) });
export const createReminderController = (service: ReminderService) => new ReminderController(service);
