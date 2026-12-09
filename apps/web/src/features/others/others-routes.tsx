import { Route } from 'react-router-dom';
import { MembershipCardListPage, MembershipCardPage } from '@/features/clients';
import { CylinderReportsPage, CylinderSetupPage, CylinderTestListPage, CylinderTestPage } from './pages/cylinder.pages';
import { CouponEntryPage, CouponListPage, GiftCardEntryPage, GiftCardListPage } from './pages/discount.pages';
import { InstallmentEntryPage, InstallmentListPage } from './pages/installment.pages';
import { MbDayEndPage, MbDueBookPage, MbReportsPage, MbSetupPage, MbTransactionEntryPage, MbTransactionListPage, MobileBankingDashboardPage } from './pages/mobile-banking.pages';
import { BillingEntryPage, BillingListPage, BillItemListPage, BillItemPage, BillSettingPage } from './pages/monthly-bill.pages';
import { StockAuditPage, StockAuditReportPage } from './pages/stock-audit.pages';
import { TargetSettingsPage } from './pages/target.page';
import { ChalanEntryPage, ChalanListPage, DamageEntryPage, DamageListPage, QuotationEntryPage, QuotationListPage, TransferEntryPage, TransferListPage } from './pages/utility.pages';
import { CollectionHistoryPage, DailyCollectionPage, DowntimeListPage, DowntimePage, DriverSetupPage, ServiceExpenseListPage, ServiceExpensePage, VehicleDashboardPage, VehicleReportsPage, VehicleSetupPage } from './pages/vehicle.pages';
import { WarrantyDashboardPage, WarrantyDeliveredPage, WarrantyListPage, WarrantyReceivedPage, WarrantyReportsPage, WarrantyReturnedPage, WarrantySentPage } from './pages/warranty.pages';

/** Every screen of Others that has a design. The Membership Card List needs the API. */
export const OthersRoutes = () => (
  <>
    <Route path="/others/transfer-entry" element={<TransferEntryPage />} />
    <Route path="/others/transfer-list" element={<TransferListPage />} />
    <Route path="/others/quotation-entry" element={<QuotationEntryPage />} />
    <Route path="/others/quotation-list" element={<QuotationListPage />} />
    <Route path="/others/chalan-entry" element={<ChalanEntryPage />} />
    <Route path="/others/chalan-list" element={<ChalanListPage />} />
    <Route path="/others/damage-entry" element={<DamageEntryPage />} />
    <Route path="/others/damage-list" element={<DamageListPage />} />
    <Route path="/others/stock-audit" element={<StockAuditPage />} />
    <Route path="/others/stock-audit-report" element={<StockAuditReportPage />} />
    <Route path="/others/membership-card" element={<MembershipCardPage />} />
    <Route path="/others/membership-card-list" element={<MembershipCardListPage />} />
    <Route path="/others/coupon" element={<CouponEntryPage />} />
    <Route path="/others/coupon-list" element={<CouponListPage />} />
    <Route path="/others/gift-card" element={<GiftCardEntryPage />} />
    <Route path="/others/gift-card-list" element={<GiftCardListPage />} />
    <Route path="/others/target-settings" element={<TargetSettingsPage />} />
    <Route path="/others/installment" element={<InstallmentEntryPage />} />
    <Route path="/others/installment-list" element={<InstallmentListPage />} />
    <Route path="/others/warranty" element={<WarrantyDashboardPage />} />
    <Route path="/others/warranty/received" element={<WarrantyReceivedPage />} />
    <Route path="/others/warranty/sent-to-supplier" element={<WarrantySentPage />} />
    <Route path="/others/warranty/returned-from-supplier" element={<WarrantyReturnedPage />} />
    <Route path="/others/warranty/delivered-to-customer" element={<WarrantyDeliveredPage />} />
    <Route path="/others/warranty/list" element={<WarrantyListPage />} />
    <Route path="/others/warranty/reports" element={<WarrantyReportsPage />} />
    <Route path="/others/monthly-bill" element={<BillingEntryPage />} />
    <Route path="/others/monthly-bill/add-item" element={<BillItemPage />} />
    <Route path="/others/monthly-bill/item-list" element={<BillItemListPage />} />
    <Route path="/others/monthly-bill/billing-list" element={<BillingListPage />} />
    <Route path="/others/monthly-bill/setting" element={<BillSettingPage />} />
    <Route path="/others/vehicle-management" element={<VehicleDashboardPage />} />
    <Route path="/others/vehicle-management/add-vehicle" element={<VehicleSetupPage />} />
    <Route path="/others/vehicle-management/add-driver" element={<DriverSetupPage />} />
    <Route path="/others/vehicle-management/collection" element={<DailyCollectionPage />} />
    <Route path="/others/vehicle-management/collection-history" element={<CollectionHistoryPage />} />
    <Route path="/others/vehicle-management/expense" element={<ServiceExpensePage />} />
    <Route path="/others/vehicle-management/expense-list" element={<ServiceExpenseListPage />} />
    <Route path="/others/vehicle-management/downtime" element={<DowntimePage />} />
    <Route path="/others/vehicle-management/downtime-list" element={<DowntimeListPage />} />
    <Route path="/others/vehicle-management/reports" element={<VehicleReportsPage />} />
    <Route path="/others/vehicle-management/cylinder-setup" element={<CylinderSetupPage />} />
    <Route path="/others/vehicle-management/cylinder-test" element={<CylinderTestPage />} />
    <Route path="/others/vehicle-management/cylinder-test-list" element={<CylinderTestListPage />} />
    <Route path="/others/vehicle-management/cylinder-reports" element={<CylinderReportsPage />} />
    <Route path="/others/mobile-banking" element={<MobileBankingDashboardPage />} />
    <Route path="/others/mobile-banking/transaction" element={<MbTransactionEntryPage />} />
    <Route path="/others/mobile-banking/transaction-list" element={<MbTransactionListPage />} />
    <Route path="/others/mobile-banking/day-end" element={<MbDayEndPage />} />
    <Route path="/others/mobile-banking/due-book" element={<MbDueBookPage />} />
    <Route path="/others/mobile-banking/reports" element={<MbReportsPage />} />
    <Route path="/others/mobile-banking/wallet-setup" element={<MbSetupPage />} />
  </>
);
