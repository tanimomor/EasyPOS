import { Route } from 'react-router-dom';
import { PosPage } from './pages/pos.page';
import { SalesDashboardPage } from './pages/sales-dashboard.page';
import { DeliveredListPage, SalesDeliveryPage, SalesListPage, SalesOrderListPage, SalesReturnedListPage } from './pages/sales-lists.page';
import { SalesOrderPage } from './pages/sales-order.page';
import { SalesReturnPage } from './pages/sales-return.page';
import { SalesPage } from './pages/sales.page';

/** Every screen of Inventory > Sales. */
export const SalesRoutes = () => (
  <>
    <Route path="/sales/dashboard" element={<SalesDashboardPage />} />
    <Route path="/sales/pos" element={<PosPage />} />
    <Route path="/sales/order" element={<SalesOrderPage />} />
    <Route path="/sales/order-list" element={<SalesOrderListPage />} />
    <Route path="/sales/add" element={<SalesPage />} />
    <Route path="/sales/list" element={<SalesListPage />} />
    <Route path="/sales/delivery" element={<SalesDeliveryPage />} />
    <Route path="/sales/delivered" element={<DeliveredListPage />} />
    <Route path="/sales/return" element={<SalesReturnPage />} />
    <Route path="/sales/returned-list" element={<SalesReturnedListPage />} />
  </>
);
