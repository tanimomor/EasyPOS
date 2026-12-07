import { render } from '@testing-library/react';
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
