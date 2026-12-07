import { Route } from 'react-router-dom';
import { AddClientPage } from './pages/add-client.page';
import { ClientListPage } from './pages/client-list.page';
import { MembershipCardPage } from './pages/membership-card.page';
import { RoadSetupPage } from './pages/road-setup.page';

/** Every screen of Inventory > Client that has a design. */
export const ClientsRoutes = () => (
  <>
    <Route path="/client/add" element={<AddClientPage />} />
    <Route path="/client/list" element={<ClientListPage />} />
    <Route path="/client/road-setup" element={<RoadSetupPage />} />
    <Route path="/client/membership-card" element={<MembershipCardPage />} />
  </>
);
