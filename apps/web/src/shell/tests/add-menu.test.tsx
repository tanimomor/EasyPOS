import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { show } from '@/test/render';
import { AddMenu } from '../add-menu';

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

const renderMenu = (onClose: () => void) =>
  show(
    <>
      <AddMenu onClose={onClose} />
      <LocationDisplay />
    </>,
  );

describe('AddMenu', () => {
  it('navigates to the shortcut path and closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderMenu(onClose);

    await user.click(screen.getByRole('menuitem', { name: /add item/i }));

    expect(screen.getByTestId('location').textContent).toBe('/inventory/item/add-item');
    expect(onClose).toHaveBeenCalled();
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderMenu(onClose);

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });

  it('closes on an outside click', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderMenu(onClose);

    await user.click(document.body);

    expect(onClose).toHaveBeenCalled();
  });
});
