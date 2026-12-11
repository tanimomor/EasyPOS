import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { EmployeeService } from '../employees';
import type { UserService } from '../users';
import { DrizzleAttendanceRepository } from './attendance.repository';
import { DrizzleHonorariumRepository } from './honorarium.repository';
import {
  AttendanceController,
  HonorariumController,
  SalaryPaymentController,
  SalarySettingController,
  SrCommissionController,
  WagesItemController,
} from './payroll.controller';
import { PayrollService } from './payroll.service';
import { DrizzleSalaryPaymentRepository } from './salary-payment.repository';
import { DrizzleSalarySettingRepository } from './salary-setting.repository';
import { DrizzleSrCommissionRepository } from './sr-commission.repository';
import { DrizzleWagesItemRepository } from './wages-item.repository';

export { attendanceRoutes, honorariumRoutes, salaryPaymentRoutes, salarySettingRoutes, srCommissionRoutes, wagesItemRoutes } from './payroll.routes';
export { PayrollService } from './payroll.service';

export const createPayrollService = (deps: { db: Database; employees: EmployeeService; users: UserService; clock: Clock }) =>
  new PayrollService({
    ...deps,
    wagesItems: new DrizzleWagesItemRepository(deps.db),
    honoraria: new DrizzleHonorariumRepository(deps.db),
    salarySettings: new DrizzleSalarySettingRepository(deps.db),
    salaryPayments: new DrizzleSalaryPaymentRepository(deps.db),
    attendance: new DrizzleAttendanceRepository(deps.db),
    srCommissions: new DrizzleSrCommissionRepository(deps.db),
  });

export const createWagesItemController = (service: PayrollService) => new WagesItemController(service);
export const createHonorariumController = (service: PayrollService) => new HonorariumController(service);
export const createSalarySettingController = (service: PayrollService) => new SalarySettingController(service);
export const createSalaryPaymentController = (service: PayrollService) => new SalaryPaymentController(service);
export const createAttendanceController = (service: PayrollService) => new AttendanceController(service);
export const createSrCommissionController = (service: PayrollService) => new SrCommissionController(service);
