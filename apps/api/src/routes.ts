import { Router } from 'express';
import type { Config } from './config/env';
import type { Database } from './db/client';
import type { Clock } from './lib/clock';
import type { Logger } from './lib/logger';
import { createBlobStorage, type PictureStorage } from './lib/storage';
import { authenticate } from './middleware/authenticate';
import { authRateLimit } from './middleware/rate-limit';
import { authRoutes, createAuthController } from './modules/auth';
import { clientRoutes, createClientController, createClientService } from './modules/clients';
import { createEmployeeController, createEmployeeService, employeeRoutes } from './modules/employees';
import { clientMoneyRoutes, createClientMoneyControllers, createClientMoneyService } from './modules/client-money';
import { createDiscountController, discountRoutes } from './modules/discounts';
import { createFileController, fileRoutes } from './modules/files';
import { createImeiController, createImeiService, imeiRoutes } from './modules/imeis';
import { createItemGroupController, createItemGroupService, itemGroupRoutes } from './modules/item-groups';
import { createProductController, createProductService, productRoutes, type ProductService } from './modules/products';
import { createPurchaseController, purchaseRoutes } from './modules/purchases';
import { createSaleController, saleRoutes } from './modules/sales';
import { createSettingController, createSettingService, settingRoutes } from './modules/settings';
import { createNoteController, createNoteService, noteRoutes } from './modules/notes';
import { createReminderController, createReminderService, reminderRoutes } from './modules/reminders';
import { createShopVisitController, createShopVisitService, shopVisitRoutes } from './modules/shop-visits';
import { createTicketController, createTicketService, ticketRoutes } from './modules/tickets';
import { createSoftwareUpdateController, createSoftwareUpdateService, softwareUpdateRoutes } from './modules/software-updates';
import { createTaskController, createTaskService, taskRoutes } from './modules/tasks';
import { createStockAuditController, createStockAuditService, stockAuditRoutes } from './modules/stock-audits';
import { bankAccountRoutes, bankEntryRoutes, createBankAccountController, createBankEntryControllers, createBankService } from './modules/banks';
import { checkEntryRoutes, createCheckEntryControllers, createCheckService, createPendingCheckController, pendingCheckRoutes } from './modules/checks';
import { assetRoutes, createAssetController, createAssetService } from './modules/assets';
import {
  accountItemRoutes,
  cashAdjustmentRoutes,
  cashTransferRoutes,
  createAccountItemController,
  createAccountService,
  createCashAdjustmentController,
  createCashTransferController,
  createItemWiseControllers,
  createOtherBillController,
  createVoucherControllers,
  itemWiseRoutes,
  otherBillRoutes,
  voucherRoutes,
} from './modules/accounts';
import { createUtilityDocControllers, createUtilityDocService, utilityDocRoutes } from './modules/utility-docs';
import { couponRoutes, createCouponController, createGiftCardController, createPromotionService, giftCardRoutes } from './modules/promotions';
import { createTargetController, createTargetService, targetRoutes } from './modules/targets';
import { createInstallmentController, createInstallmentService, installmentRoutes } from './modules/installments';
import { createWarrantyController, createWarrantyService, warrantyRoutes } from './modules/warranties';
import { billingRoutes, billItemRoutes, billSettingRoutes, createBillingController, createBillItemController, createBillSettingController, createMonthlyBillService } from './modules/monthly-bills';
import {
  collectRoutes,
  createCollectController,
  createDowntimeController,
  createDriverController,
  createServiceExpenseController,
  createVehicleController,
  createVehicleService,
  downtimeRoutes,
  driverRoutes,
  serviceExpenseRoutes,
  vehicleRoutes,
} from './modules/vehicles';
import {
  createMbEntryController,
  createMbPersonController,
  createMbServiceController,
  createMbSettingsController,
  createMobileBankingService,
  mbEntryRoutes,
  mbPersonRoutes,
  mbServiceRoutes,
  mbSettingsRoutes,
} from './modules/mobile-banking';
import {
  createCylinderService,
  createCylinderSetupController,
  createCylinderTestController,
  cylinderSetupRoutes,
  cylinderTestRoutes,
} from './modules/cylinders';
import {
  attendanceRoutes,
  createAttendanceController,
  createHonorariumController,
  createPayrollService,
  createSalaryPaymentController,
  createSalarySettingController,
  createSrCommissionController,
  createWagesItemController,
  honorariumRoutes,
  salaryPaymentRoutes,
  salarySettingRoutes,
  srCommissionRoutes,
  wagesItemRoutes,
} from './modules/payroll';
import { createStockService } from './modules/stock';
import { createTenantService } from './modules/tenants';
import { createTransferController, transferRoutes } from './modules/transfers';
import { createUserService } from './modules/users';

export interface AppDeps {
  config: Config;
  db: Database;
  logger: Logger;
  clock: Clock;
  /** Tests give their own; otherwise Vercel Blob. */
  storage?: PictureStorage;
}

/** Where the parts are put together: each module's service gets its repository here, once. */
export function buildRouter({ config, db, clock, storage: given }: AppDeps): Router {
  const storage = given ?? createBlobStorage(Boolean(config.BLOB_STORE_ID || config.BLOB_READ_WRITE_TOKEN));
  const tenants = createTenantService(db);
  const users = createUserService(db);
  const stock = createStockService(db);
  const auth = createAuthController({ db, config, clock, tenants, users });

  // Groups and items need each other: a group cannot be deleted while an item uses it, and an item needs its groups.
  // The group service is given a question to ask, so neither module imports the other's internals.
  let products!: ProductService;
  const groups = createItemGroupService(db, (tenantId, groupId) => products.isGroupUsed(tenantId, groupId));
  products = createProductService({ db, groups, stock, users, tenants, storage });

  const clients = createClientService({ db, users, clock });

  const clientMoney = createClientMoneyControllers(createClientMoneyService({ db, clients, users, clock }));
  const employees = createEmployeeService({ db, users, clock });
  const shopVisits = createShopVisitService({ db, users });
  const stockAudits = createStockAuditService({ db, products, stock, users });
  const bankService = createBankService({ db, users, clock });
  const bankEntries = createBankEntryControllers(bankService);
  const checkService = createCheckService({ db, banks: bankService, users });
  const checkEntries = createCheckEntryControllers(checkService);
  const assetService = createAssetService({ db, users, clock });
  const settings = createSettingService(db, tenants, storage);
  const accountService = createAccountService({ db, users, employees, settings, clock });
  const vouchers = createVoucherControllers(accountService);
  const itemWise = createItemWiseControllers(accountService);
  const utilityDocs = createUtilityDocControllers(createUtilityDocService({ db, products, users, clock }));
  const promotionService = createPromotionService(db);
  const targetService = createTargetService(db);
  const installmentService = createInstallmentService({ db, clock });
  const warrantyService = createWarrantyService({ db, products, clock });
  const monthlyBillService = createMonthlyBillService({ db, users, clock });
  const vehicleService = createVehicleService({ db, users, clock });
  const mobileBankingService = createMobileBankingService({ db, settings, users, clock });
  const cylinderService = createCylinderService({ db, settings, users });
  const payrollService = createPayrollService({ db, employees, users, clock });
  const noteService = createNoteService({ db });
  const taskService = createTaskService({ db, employees, users, clock });
  const reminderService = createReminderService({ db, users });
  const ticketService = createTicketService({ db, users });
  const softwareUpdateService = createSoftwareUpdateService({ db, settings });

  const requireSignIn = authenticate(config.JWT_SECRET);
  const router = Router();
  router.use('/auth', authRoutes({ controller: auth, authenticate: requireSignIn, limiter: authRateLimit(config) }));
  router.use('/item-groups', itemGroupRoutes({ controller: createItemGroupController(groups), authenticate: requireSignIn }));
  router.use('/products', productRoutes({ controller: createProductController(products), authenticate: requireSignIn }));
  router.use('/transfers', transferRoutes({ controller: createTransferController({ db, products, stock, users, clock }), authenticate: requireSignIn }));
  router.use('/imeis', imeiRoutes({ controller: createImeiController(createImeiService(db, products)), authenticate: requireSignIn }));
  router.use('/discounts', discountRoutes({ controller: createDiscountController(db, products, clock), authenticate: requireSignIn }));
  router.use('/settings', settingRoutes({ controller: createSettingController(settings), authenticate: requireSignIn }));
  router.use('/clients', clientRoutes({ controller: createClientController(clients), authenticate: requireSignIn }));
  router.use('/purchases', purchaseRoutes({ controller: createPurchaseController({ db, clients, products, stock, users, clock }), authenticate: requireSignIn }));
  router.use('/sales', saleRoutes({ controller: createSaleController({ db, clients, products, stock, users, clock }), authenticate: requireSignIn }));
  router.use('/client-payments', clientMoneyRoutes({ controller: clientMoney.payments, authenticate: requireSignIn }));
  router.use('/client-receives', clientMoneyRoutes({ controller: clientMoney.receives, authenticate: requireSignIn }));
  router.use('/employees', employeeRoutes({ controller: createEmployeeController(employees), authenticate: requireSignIn }));
  router.use('/files', fileRoutes({ controller: createFileController(storage), authenticate: requireSignIn }));
  router.use('/shop-visits', shopVisitRoutes({ controller: createShopVisitController(shopVisits), authenticate: requireSignIn }));
  router.use('/notes', noteRoutes({ controller: createNoteController(noteService), authenticate: requireSignIn }));
  router.use('/tasks', taskRoutes({ controller: createTaskController(taskService), authenticate: requireSignIn }));
  router.use('/reminders', reminderRoutes({ controller: createReminderController(reminderService), authenticate: requireSignIn }));
  router.use('/tickets', ticketRoutes({ controller: createTicketController(ticketService), authenticate: requireSignIn }));
  router.use('/software-updates', softwareUpdateRoutes({ controller: createSoftwareUpdateController(softwareUpdateService), authenticate: requireSignIn }));
  router.use('/stock-audits', stockAuditRoutes({ controller: createStockAuditController(stockAudits), authenticate: requireSignIn }));
  router.use('/banks', bankAccountRoutes({ controller: createBankAccountController(bankService), authenticate: requireSignIn }));
  router.use('/bank-receives', bankEntryRoutes({ controller: bankEntries.receives, authenticate: requireSignIn }));
  router.use('/bank-payments', bankEntryRoutes({ controller: bankEntries.payments, authenticate: requireSignIn }));
  router.use('/bank-charges', bankEntryRoutes({ controller: bankEntries.charges, authenticate: requireSignIn }));
  router.use('/pending-checks', pendingCheckRoutes({ controller: createPendingCheckController(checkService), authenticate: requireSignIn }));
  router.use('/check-receives', checkEntryRoutes({ controller: checkEntries.receives, authenticate: requireSignIn }));
  router.use('/check-payments', checkEntryRoutes({ controller: checkEntries.payments, authenticate: requireSignIn }));
  router.use('/assets', assetRoutes({ controller: createAssetController(assetService), authenticate: requireSignIn }));
  router.use('/account-items', accountItemRoutes({ controller: createAccountItemController(accountService), authenticate: requireSignIn }));
  router.use('/account-incomes', voucherRoutes({ controller: vouchers.incomes, authenticate: requireSignIn }));
  router.use('/account-expenses', voucherRoutes({ controller: vouchers.expenses, authenticate: requireSignIn }));
  router.use('/item-wise-incomes', itemWiseRoutes({ controller: itemWise.incomes, authenticate: requireSignIn }));
  router.use('/item-wise-expenses', itemWiseRoutes({ controller: itemWise.expenses, authenticate: requireSignIn }));
  router.use('/other-bills', otherBillRoutes({ controller: createOtherBillController(accountService), authenticate: requireSignIn }));
  router.use('/cash-transfers', cashTransferRoutes({ controller: createCashTransferController(accountService), authenticate: requireSignIn }));
  router.use('/cash-adjustments', cashAdjustmentRoutes({ controller: createCashAdjustmentController(accountService), authenticate: requireSignIn }));
  router.use('/transfer-docs', utilityDocRoutes({ controller: utilityDocs.transfers, authenticate: requireSignIn }));
  router.use('/quotations', utilityDocRoutes({ controller: utilityDocs.quotations, authenticate: requireSignIn }));
  router.use('/chalans', utilityDocRoutes({ controller: utilityDocs.chalans, authenticate: requireSignIn }));
  router.use('/damages', utilityDocRoutes({ controller: utilityDocs.damages, authenticate: requireSignIn }));
  router.use('/coupons', couponRoutes({ controller: createCouponController(promotionService), authenticate: requireSignIn }));
  router.use('/gift-cards', giftCardRoutes({ controller: createGiftCardController(promotionService), authenticate: requireSignIn }));
  router.use('/targets', targetRoutes({ controller: createTargetController(targetService), authenticate: requireSignIn }));
  router.use('/installments', installmentRoutes({ controller: createInstallmentController(installmentService), authenticate: requireSignIn }));
  router.use('/warranties', warrantyRoutes({ controller: createWarrantyController(warrantyService), authenticate: requireSignIn }));
  router.use('/bill-items', billItemRoutes({ controller: createBillItemController(monthlyBillService), authenticate: requireSignIn }));
  router.use('/billings', billingRoutes({ controller: createBillingController(monthlyBillService), authenticate: requireSignIn }));
  router.use('/bill-settings', billSettingRoutes({ controller: createBillSettingController(monthlyBillService), authenticate: requireSignIn }));
  router.use('/vehicles', vehicleRoutes({ controller: createVehicleController(vehicleService), authenticate: requireSignIn }));
  router.use('/drivers', driverRoutes({ controller: createDriverController(vehicleService), authenticate: requireSignIn }));
  router.use('/vehicle-collections', collectRoutes({ controller: createCollectController(vehicleService), authenticate: requireSignIn }));
  router.use('/vehicle-expenses', serviceExpenseRoutes({ controller: createServiceExpenseController(vehicleService), authenticate: requireSignIn }));
  router.use('/vehicle-downtimes', downtimeRoutes({ controller: createDowntimeController(vehicleService), authenticate: requireSignIn }));
  router.use('/mb-services', mbServiceRoutes({ controller: createMbServiceController(mobileBankingService), authenticate: requireSignIn }));
  router.use('/mb-entries', mbEntryRoutes({ controller: createMbEntryController(mobileBankingService), authenticate: requireSignIn }));
  router.use('/mb-people', mbPersonRoutes({ controller: createMbPersonController(mobileBankingService), authenticate: requireSignIn }));
  router.use('/mb-settings', mbSettingsRoutes({ controller: createMbSettingsController(mobileBankingService), authenticate: requireSignIn }));
  router.use('/cylinder-setup', cylinderSetupRoutes({ controller: createCylinderSetupController(cylinderService), authenticate: requireSignIn }));
  router.use('/cylinder-tests', cylinderTestRoutes({ controller: createCylinderTestController(cylinderService), authenticate: requireSignIn }));
  router.use('/wages-items', wagesItemRoutes({ controller: createWagesItemController(payrollService), authenticate: requireSignIn }));
  router.use('/honoraria', honorariumRoutes({ controller: createHonorariumController(payrollService), authenticate: requireSignIn }));
  router.use('/salary-settings', salarySettingRoutes({ controller: createSalarySettingController(payrollService), authenticate: requireSignIn }));
  router.use('/salary-payments', salaryPaymentRoutes({ controller: createSalaryPaymentController(payrollService), authenticate: requireSignIn }));
  router.use('/attendance', attendanceRoutes({ controller: createAttendanceController(payrollService), authenticate: requireSignIn }));
  router.use('/sr-commissions', srCommissionRoutes({ controller: createSrCommissionController(payrollService), authenticate: requireSignIn }));
  return router;
}
