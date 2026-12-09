import { Route } from 'react-router-dom';
import { AssetDisposalListPage, AssetDisposalPage, AssetEntryPage, AssetListPage, AssetMaintenanceListPage, AssetMaintenancePage, AssetReportPage } from './pages/asset.pages';
import { BankEntryPage } from './pages/bank-entry.page';
import { BankListPage } from './pages/bank-list.page';
import { BankChargeListPage, BankChargePage, BankPaymentListPage, BankPaymentPage, BankReceiveListPage, BankReceivePage } from './pages/bank-move.pages';
import { CheckPaymentListPage, CheckPaymentPage, CheckReceiveListPage, CheckReceivePage, PendingCheckEntryPage } from './pages/check.pages';

/** Every screen of Bank > Bank and Check that has a design. Assets have all seven. */
export const BankRoutes = () => (
  <>
    <Route path="/bank" element={<BankEntryPage />} />
    <Route path="/bank/list" element={<BankListPage />} />
    <Route path="/bank/payment" element={<BankPaymentPage />} />
    <Route path="/bank/payment-list" element={<BankPaymentListPage />} />
    <Route path="/bank/receive" element={<BankReceivePage />} />
    <Route path="/bank/received-list" element={<BankReceiveListPage />} />
    <Route path="/bank/charge" element={<BankChargePage />} />
    <Route path="/bank/charge-list" element={<BankChargeListPage />} />
    <Route path="/bank/pending-check-entry" element={<PendingCheckEntryPage />} />
    <Route path="/bank/pending-check-payment" element={<CheckPaymentPage />} />
    <Route path="/bank/pending-check-payment-list" element={<CheckPaymentListPage />} />
    <Route path="/bank/pending-check-receive" element={<CheckReceivePage />} />
    <Route path="/bank/pending-check-receive-list" element={<CheckReceiveListPage />} />
    <Route path="/bank/assets/add" element={<AssetEntryPage />} />
    <Route path="/bank/assets/list" element={<AssetListPage />} />
    <Route path="/bank/assets/maintenance" element={<AssetMaintenancePage />} />
    <Route path="/bank/assets/maintenance-list" element={<AssetMaintenanceListPage />} />
    <Route path="/bank/assets/disposal" element={<AssetDisposalPage />} />
    <Route path="/bank/assets/disposal-list" element={<AssetDisposalListPage />} />
    <Route path="/bank/assets/report" element={<AssetReportPage />} />
  </>
);
