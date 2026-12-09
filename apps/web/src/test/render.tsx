import { render, screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastHost } from '@/shared/ui/toast';

/** A screen inside a router, with the place where toasts appear. */
export const show = (ui: React.ReactElement, path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      {ui}
      <ToastHost />
    </MemoryRouter>,
  );

/** A document list opens on today. This empties the two dates, to see the older ones. */
export const allDates = async (user: UserEvent) => {
  await user.clear(screen.getByLabelText('From Date'));
  await user.clear(screen.getByLabelText('To Date'));
  await user.click(screen.getByRole('button', { name: /^(search|filter by date)$/i }));
};
