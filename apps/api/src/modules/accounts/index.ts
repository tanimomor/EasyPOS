import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { EmployeeService } from '../employees';
import type { SettingService } from '../settings';
import type { UserService } from '../users';
import { DrizzleAccountItemRepository } from './account-item.repository';
import { AccountItemController, CashAdjustmentController, CashTransferController, ItemWiseController, OtherBillController, VoucherController } from './account.controller';
import { AccountService } from './account.service';
import { DrizzleCashRepository } from './cash.repository';
import { DrizzleItemWiseRepository } from './item-wise.repository';
import { DrizzleOtherBillRepository } from './other-bill.repository';
import { DrizzleVoucherRepository } from './voucher.repository';

export { accountItemRoutes, cashAdjustmentRoutes, cashTransferRoutes, itemWiseRoutes, otherBillRoutes, voucherRoutes } from './account.routes';
export { AccountService } from './account.service';

export const createAccountService = (deps: { db: Database; users: UserService; employees: EmployeeService; settings: SettingService; clock: Clock }) =>
  new AccountService({
    ...deps,
    items: new DrizzleAccountItemRepository(deps.db),
    vouchers: new DrizzleVoucherRepository(deps.db),
    itemWise: new DrizzleItemWiseRepository(deps.db),
    otherBills: new DrizzleOtherBillRepository(deps.db),
    cash: new DrizzleCashRepository(deps.db),
  });

export const createAccountItemController = (service: AccountService) => new AccountItemController(service);
export const createVoucherControllers = (service: AccountService) => ({ incomes: new VoucherController(service, 'income'), expenses: new VoucherController(service, 'expense') });
export const createItemWiseControllers = (service: AccountService) => ({ incomes: new ItemWiseController(service, 'income'), expenses: new ItemWiseController(service, 'expense') });
export const createOtherBillController = (service: AccountService) => new OtherBillController(service);
export const createCashTransferController = (service: AccountService) => new CashTransferController(service);
export const createCashAdjustmentController = (service: AccountService) => new CashAdjustmentController(service);
