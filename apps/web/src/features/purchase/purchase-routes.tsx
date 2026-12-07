import { Route } from 'react-router-dom';
import { PurchaseOrderPage } from './pages/purchase-order.page';
import { PurchaseListPage, PurchaseOrderListPage, PurchaseReturnedListPage } from './pages/purchase-lists.page';
import { PurchaseReturnPage } from './pages/purchase-return.page';
import { PurchasePage } from './pages/purchase.page';

/** Every screen of Inventory > Purchase. */
export const PurchaseRoutes = () => (
  <>
    <Route path="/purchase/order" element={<PurchaseOrderPage />} />
    <Route path="/purchase/order-list" element={<PurchaseOrderListPage />} />
    <Route path="/purchase/add" element={<PurchasePage />} />
    <Route path="/purchase/list" element={<PurchaseListPage />} />
    <Route path="/purchase/return" element={<PurchaseReturnPage />} />
    <Route path="/purchase/returned-list" element={<PurchaseReturnedListPage />} />
  </>
);
