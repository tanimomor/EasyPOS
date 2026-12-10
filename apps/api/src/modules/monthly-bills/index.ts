import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { UserService } from '../users';
import { DrizzleBillItemRepository } from './bill-item.repository';
import { DrizzleBillSettingRepository } from './bill-setting.repository';
import { DrizzleBillingRepository } from './billing.repository';
import { BillingController, BillItemController, BillSettingController } from './monthly-bill.controller';
import { MonthlyBillService } from './monthly-bill.service';

export { billingRoutes, billItemRoutes, billSettingRoutes } from './monthly-bill.routes';
export { MonthlyBillService } from './monthly-bill.service';

export const createMonthlyBillService = (deps: { db: Database; users: UserService; clock: Clock }) =>
  new MonthlyBillService({ ...deps, items: new DrizzleBillItemRepository(deps.db), billings: new DrizzleBillingRepository(deps.db), settings: new DrizzleBillSettingRepository(deps.db) });

export const createBillItemController = (service: MonthlyBillService) => new BillItemController(service);
export const createBillingController = (service: MonthlyBillService) => new BillingController(service);
export const createBillSettingController = (service: MonthlyBillService) => new BillSettingController(service);
