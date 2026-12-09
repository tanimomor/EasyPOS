import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { UserService } from '../users';
import { EmployeeController } from './employee.controller';
import { DrizzleEmployeeRepository } from './employee.repository';
import { EmployeeService } from './employee.service';

export { employeeRoutes } from './employee.routes';
export { EmployeeService } from './employee.service';

export const createEmployeeService = (deps: { db: Database; users: UserService; clock: Clock }) => new EmployeeService({ ...deps, repository: new DrizzleEmployeeRepository(deps.db) });
export const createEmployeeController = (service: EmployeeService) => new EmployeeController(service);
