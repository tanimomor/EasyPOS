import { Navigate, Route } from 'react-router-dom';
import { BranchInfoPage } from './pages/branch-info.page';
import { ChangePasswordPage } from './pages/change-password.page';
import { HelpCenterPage } from './pages/help-center.page';
import { NotesPage } from './pages/notes.page';
import { ReminderListPage, ReminderPage } from './pages/reminder.pages';
import { TaskListPage, TaskPage } from './pages/task.pages';

/** Every screen of Security & Setup that has a design: Branch Information, Account Security, Notes, Task, Reminder and the Help Center. */
export const SecurityRoutes = () => (
  <>
    <Route path="/security/branch-information" element={<BranchInfoPage />} />
    <Route path="/security/change-password" element={<ChangePasswordPage />} />
    <Route path="/security/sorol-note" element={<NotesPage />} />
    <Route path="/security/task" element={<TaskPage />} />
    <Route path="/security/task-list" element={<TaskListPage />} />
    <Route path="/security/reminder-entry" element={<ReminderPage />} />
    <Route path="/security/reminder-list" element={<ReminderListPage />} />
    <Route path="/security/help-center" element={<HelpCenterPage />} />
    {/* The Menu Dashboard lists Installment under Security; the screens are in Others. */}
    <Route path="/security/installment-entry" element={<Navigate to="/others/installment" replace />} />
    <Route path="/security/installment-list" element={<Navigate to="/others/installment-list" replace />} />
  </>
);
