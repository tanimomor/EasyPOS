import { Route } from 'react-router-dom';
import { DashboardPage } from './pages/dashboard.page';
import { MenuDashboardPage } from './pages/menu-dashboard.page';

/** Dashboard and Menu Dashboard. */
export const DashboardRoutes = () => (
  <>
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/dashboard/menu" element={<MenuDashboardPage />} />
  </>
);
