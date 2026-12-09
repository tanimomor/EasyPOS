import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthGate } from './features/auth/auth-gate';
import { RegisterPage } from './features/auth/register.page';
import { SignInPage } from './features/auth/sign-in.page';
import { ClientsRoutes } from './features/clients/clients-routes';
import { AccountsRoutes } from './features/accounts/accounts-routes';
import { SecurityRoutes } from './features/security/security-routes';
import { BankRoutes } from './features/bank/bank-routes';
import { EmployeeRoutes } from './features/employee/employee-routes';
import { OthersRoutes } from './features/others/others-routes';
import { ReportsRoutes } from './features/reports/reports-routes';
import { PurchaseRoutes } from './features/purchase/purchase-routes';
import { SalesRoutes } from './features/sales/sales-routes';
import { DashboardRoutes } from './features/dashboard/dashboard-routes';
import { ItemsRoutes } from './features/items/items-routes';
import { AppLayout } from './shell/app-layout';
import { PLACEHOLDER_PATHS } from './shell/menu-data';
import { NotBuiltPage } from './shell/not-built-page';

export function App() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<AuthGate />}>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        {DashboardRoutes()}
        {ItemsRoutes()}
        {ClientsRoutes()}
        {EmployeeRoutes()}
        {BankRoutes()}
        {OthersRoutes()}
        {AccountsRoutes()}
        {SecurityRoutes()}
        {PurchaseRoutes()}
        {SalesRoutes()}
        {ReportsRoutes()}
        {PLACEHOLDER_PATHS.map((path) => (
          <Route key={path} path={path} element={<NotBuiltPage />} />
        ))}
        <Route path="*" element={<NotBuiltPage />} />
      </Route>
      </Route>
    </Routes>
  );
}
