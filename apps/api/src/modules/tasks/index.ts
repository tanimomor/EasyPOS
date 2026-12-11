import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { EmployeeService } from '../employees';
import type { UserService } from '../users';
import { TaskController } from './task.controller';
import { DrizzleTaskRepository } from './task.repository';
import { TaskService } from './task.service';

export { taskRoutes } from './task.routes';
export { TaskService } from './task.service';

export const createTaskService = (deps: { db: Database; employees: EmployeeService; users: UserService; clock: Clock }) =>
  new TaskService({ ...deps, repository: new DrizzleTaskRepository(deps.db) });
export const createTaskController = (service: TaskService) => new TaskController(service);
