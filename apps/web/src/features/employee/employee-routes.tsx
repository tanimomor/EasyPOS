import { Route } from 'react-router-dom';
import { AttendancePage } from './pages/attendance.page';
import { EmployeeEntryPage } from './pages/employee-entry.page';
import { EmployeeListPage } from './pages/employee-list.page';
import { HrDashboardPage } from './pages/hr-dashboard.page';
import { HonorariumListPage } from './pages/honorarium-list.page';
import { HonorariumPage } from './pages/honorarium.page';
import { SalaryPaymentListPage } from './pages/payment-list.page';
import { PaymentSalaryPage } from './pages/payment-salary.page';
import { SalarySettingPage } from './pages/salary-setting.page';
import { SrCommissionListPage } from './pages/sr-commission-list.page';
import { WagesItemListPage } from './pages/wages-item-list.page';
import { WagesItemPage } from './pages/wages-item.page';

/** Every screen of Employee and Honorarium that has a design. SR Sales Commission entry has no picture. */
export const EmployeeRoutes = () => (
  <>
    <Route path="/employee/hr-dashboard" element={<HrDashboardPage />} />
    <Route path="/employee" element={<EmployeeEntryPage />} />
    <Route path="/employee/list" element={<EmployeeListPage />} />
    <Route path="/employee/salary-configuration" element={<SalarySettingPage />} />
    <Route path="/employee/payment-salary" element={<PaymentSalaryPage />} />
    <Route path="/employee/payment-list" element={<SalaryPaymentListPage />} />
    <Route path="/employee/sr-commission-list" element={<SrCommissionListPage />} />
    <Route path="/employee/attendance" element={<AttendancePage />} />
    <Route path="/honorarium/add-items" element={<WagesItemPage />} />
    <Route path="/honorarium/view-items" element={<WagesItemListPage />} />
    <Route path="/honorarium/add" element={<HonorariumPage />} />
    <Route path="/honorarium/view" element={<HonorariumListPage />} />
  </>
);
