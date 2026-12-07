import { Route } from 'react-router-dom';
import { ReportPage } from './pages/report.page';
import { ReportsDashboardPage } from './pages/reports-dashboard.page';

/** The Reports Dashboard and each report. */
export const ReportsRoutes = () => (
  <>
    <Route path="/reports" element={<ReportsDashboardPage />} />
    <Route path="/reports/:id" element={<ReportPage />} />
  </>
);
