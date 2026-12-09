import { createEmployeeSchema, employeeIdParams, employeeListQuerySchema, updateEmployeeSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { EmployeeController } from './employee.controller';

export function employeeRoutes({ controller, authenticate }: { controller: EmployeeController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('employee.read');
  const write = authorize('employee.write');

  router.get('/', read, validateQuery(employeeListQuerySchema), controller.list);
  router.post('/', write, validateBody(createEmployeeSchema), controller.create);
  router.get('/next-code', read, controller.nextCode);
  router.get('/:id', read, validateParams(employeeIdParams), controller.getById);
  router.patch('/:id', write, validateParams(employeeIdParams), validateBody(updateEmployeeSchema), controller.update);
  return router;
}
