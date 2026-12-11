import {
  attendanceIdParams,
  attendanceListQuerySchema,
  createAttendanceSchema,
  createHonorariumSchema,
  createSalaryPaymentSchema,
  createSalarySettingSchema,
  createWagesItemSchema,
  honorariumIdParams,
  honorariumListQuerySchema,
  salaryPaymentIdParams,
  salaryPaymentListQuerySchema,
  salarySettingListQuerySchema,
  srCommissionListQuerySchema,
  updateAttendanceSchema,
  updateHonorariumSchema,
  updateSalaryPaymentSchema,
  updateWagesItemSchema,
  wagesItemIdParams,
  wagesItemListQuerySchema,
} from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { AttendanceController, HonorariumController, SalaryPaymentController, SalarySettingController, SrCommissionController, WagesItemController } from './payroll.controller';

export function wagesItemRoutes({ controller, authenticate }: { controller: WagesItemController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('employee.read');
  const write = authorize('employee.write');
  router.get('/', read, validateQuery(wagesItemListQuerySchema), controller.list);
  router.post('/', write, validateBody(createWagesItemSchema), controller.create);
  router.patch('/:id', write, validateParams(wagesItemIdParams), validateBody(updateWagesItemSchema), controller.update);
  return router;
}

export function honorariumRoutes({ controller, authenticate }: { controller: HonorariumController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('employee.read');
  const write = authorize('employee.write');
  router.get('/', read, validateQuery(honorariumListQuerySchema), controller.list);
  router.post('/', write, validateBody(createHonorariumSchema), controller.create);
  router.patch('/:id', write, validateParams(honorariumIdParams), validateBody(updateHonorariumSchema), controller.update);
  return router;
}

export function salarySettingRoutes({ controller, authenticate }: { controller: SalarySettingController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('employee.read');
  const write = authorize('employee.write');
  router.get('/', read, validateQuery(salarySettingListQuerySchema), controller.list);
  router.post('/', write, validateBody(createSalarySettingSchema), controller.create);
  return router;
}

export function salaryPaymentRoutes({ controller, authenticate }: { controller: SalaryPaymentController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('employee.read');
  const write = authorize('employee.write');
  router.get('/', read, validateQuery(salaryPaymentListQuerySchema), controller.list);
  router.post('/', write, validateBody(createSalaryPaymentSchema), controller.create);
  router.patch('/:id', write, validateParams(salaryPaymentIdParams), validateBody(updateSalaryPaymentSchema), controller.update);
  return router;
}

export function attendanceRoutes({ controller, authenticate }: { controller: AttendanceController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('employee.read');
  const write = authorize('employee.write');
  router.get('/', read, validateQuery(attendanceListQuerySchema), controller.list);
  router.post('/', write, validateBody(createAttendanceSchema), controller.create);
  router.patch('/:id', write, validateParams(attendanceIdParams), validateBody(updateAttendanceSchema), controller.update);
  return router;
}

export function srCommissionRoutes({ controller, authenticate }: { controller: SrCommissionController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('employee.read');
  router.get('/', read, validateQuery(srCommissionListQuerySchema), controller.list);
  return router;
}
