import { Navigate, Route } from 'react-router-dom';
import { BranchInfoPage } from './pages/branch-info.page';
import { HelpCenterPage } from './pages/help-center.page';

/** Every screen of Security & Setup that has a design: Branch Information and the Help Center. */
export const SecurityRoutes = () => (
  <>
    <Route path="/security/branch-information" element={<BranchInfoPage />} />
    <Route path="/security/help-center" element={<HelpCenterPage />} />
    {/* The Menu Dashboard lists Installment under Security; the screens are in Others. */}
    <Route path="/security/installment-entry" element={<Navigate to="/others/installment" replace />} />
    <Route path="/security/installment-list" element={<Navigate to="/others/installment-list" replace />} />
  </>
);
