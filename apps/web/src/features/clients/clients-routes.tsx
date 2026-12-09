import { Route } from 'react-router-dom';
import { AddClientPage } from './pages/add-client.page';
import { ClientListPage } from './pages/client-list.page';
import { ClientPaymentListPage, ClientPaymentPage, ClientReceiveListPage, ClientReceivePage } from './pages/client-money.pages';
import { ShopVisitListPage, ShopVisitPage, ShopVisitReportPage } from './pages/shop-visit.pages';
import { MembershipCardListPage } from './pages/membership-card-list.page';
import { MembershipCardPage } from './pages/membership-card.page';
import { RoadSetupPage } from './pages/road-setup.page';

/** Every screen of Inventory > Client that has a design. */
export const ClientsRoutes = () => (
  <>
    <Route path="/client/add" element={<AddClientPage />} />
    <Route path="/client/list" element={<ClientListPage />} />
    <Route path="/client/road-setup" element={<RoadSetupPage />} />
    <Route path="/client/membership-card" element={<MembershipCardPage />} />
    <Route path="/client/membership-card-list" element={<MembershipCardListPage />} />
    <Route path="/client/payment" element={<ClientPaymentPage />} />
    <Route path="/client/payment-list" element={<ClientPaymentListPage />} />
    <Route path="/client/receive" element={<ClientReceivePage />} />
    <Route path="/client/received-list" element={<ClientReceiveListPage />} />
    <Route path="/client/shop-visit" element={<ShopVisitPage />} />
    <Route path="/client/shop-visit-list" element={<ShopVisitListPage />} />
    <Route path="/client/shop-visit-report" element={<ShopVisitReportPage />} />
  </>
);
