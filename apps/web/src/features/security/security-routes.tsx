import { Navigate, Route } from 'react-router-dom';
import { BranchInfoPage } from './pages/branch-info.page';
import { ChangePasswordPage } from './pages/change-password.page';
import { HelpCenterPage } from './pages/help-center.page';
import { NotesPage } from './pages/notes.page';
import { ProjectSettingsPage } from './pages/project-settings.page';
import { ReminderListPage, ReminderPage } from './pages/reminder.pages';
import { SoftwareUpdatesPage } from './pages/software-updates.page';
import { TaskListPage, TaskPage } from './pages/task.pages';
import { TicketListPage, TicketPage } from './pages/ticket.pages';

/** Every screen of Security & Setup that has a design: Branch Information, Account Security, Notes, Task, Reminder, Ticket and the Help Center. */
export const SecurityRoutes = () => (
  <>
    <Route path="/security/branch-information" element={<BranchInfoPage />} />
    <Route path="/security/change-password" element={<ChangePasswordPage />} />
    <Route path="/security/sorol-note" element={<NotesPage />} />
    <Route path="/security/task" element={<TaskPage />} />
    <Route path="/security/task-list" element={<TaskListPage />} />
    <Route path="/security/reminder-entry" element={<ReminderPage />} />
    <Route path="/security/reminder-list" element={<ReminderListPage />} />
    <Route path="/security/new-ticket" element={<TicketPage />} />
    <Route path="/security/view-ticket" element={<TicketListPage />} />
    <Route path="/security/help-center" element={<HelpCenterPage />} />
    <Route path="/security/project-settings" element={<ProjectSettingsPage />} />
    <Route path="/security/updates" element={<SoftwareUpdatesPage />} />
    {/* The Menu Dashboard lists Installment under Security; the screens are in Others. */}
    <Route path="/security/installment-entry" element={<Navigate to="/others/installment" replace />} />
    <Route path="/security/installment-list" element={<Navigate to="/others/installment-list" replace />} />
  </>
);
