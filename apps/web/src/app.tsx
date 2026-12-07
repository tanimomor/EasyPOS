import { Navigate, Route, Routes } from 'react-router-dom';
import { ClientsRoutes } from './features/clients/clients-routes';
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
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        {DashboardRoutes()}
        {ItemsRoutes()}
        {ClientsRoutes()}
        {PurchaseRoutes()}
        {SalesRoutes()}
        {PLACEHOLDER_PATHS.map((path) => (
          <Route key={path} path={path} element={<NotBuiltPage />} />
        ))}
        <Route path="*" element={<NotBuiltPage />} />
      </Route>
    </Routes>
  );
}
