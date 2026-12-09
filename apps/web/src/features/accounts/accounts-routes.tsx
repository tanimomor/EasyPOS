import { Route } from 'react-router-dom';
import { CashCountPage } from './pages/cash-count.page';
import { ExpenseAutoSettingsPage, ExpenseItemsSetupPage, IncomeItemsSetupPage } from './pages/items-setup.pages';
import {
  CashAdjustmentPage,
  CashTransferListPage,
  CashTransferPage,
  ItemWiseExpenseListPage,
  ItemWiseExpensePage,
  ItemWiseIncomeListPage,
  ItemWiseIncomePage,
  OtherBillListPage,
  OtherBillPage,
} from './pages/other.pages';
import { ExpenseEntryPage, ExpenseListPage, IncomeEntryPage, IncomeListPage } from './pages/voucher.pages';

/** Every screen of Accounts that has a design (all of them). */
export const AccountsRoutes = () => (
  <>
    <Route path="/accounts/add-income" element={<IncomeEntryPage />} />
    <Route path="/accounts/view-income" element={<IncomeListPage />} />
    <Route path="/accounts/income-items-setup" element={<IncomeItemsSetupPage />} />
    <Route path="/accounts/add-expense" element={<ExpenseEntryPage />} />
    <Route path="/accounts/view-expense" element={<ExpenseListPage />} />
    <Route path="/accounts/expense-items-setup" element={<ExpenseItemsSetupPage />} />
    <Route path="/accounts/expense-auto-settings" element={<ExpenseAutoSettingsPage />} />
    <Route path="/accounts/add-item-wise-income" element={<ItemWiseIncomePage />} />
    <Route path="/accounts/view-item-wise-income" element={<ItemWiseIncomeListPage />} />
    <Route path="/accounts/add-item-wise-expense" element={<ItemWiseExpensePage />} />
    <Route path="/accounts/view-item-wise-expense" element={<ItemWiseExpenseListPage />} />
    <Route path="/accounts/add-other-bill" element={<OtherBillPage />} />
    <Route path="/accounts/view-other-bills" element={<OtherBillListPage />} />
    <Route path="/accounts/add-transfer" element={<CashTransferPage />} />
    <Route path="/accounts/view-transfer" element={<CashTransferListPage />} />
    <Route path="/accounts/cash-adjustment" element={<CashAdjustmentPage />} />
    <Route path="/accounts/cash-count" element={<CashCountPage />} />
  </>
);
