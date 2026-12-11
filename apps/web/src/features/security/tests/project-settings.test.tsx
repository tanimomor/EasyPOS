import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { show } from '@/test/render';
import { ProjectSettingsPage } from '../pages/project-settings.page';
import { resetProjectSettingsStore, type ProjectSettings } from '../security-data';

let saved: ProjectSettings = {
  dealerMode: false, lossSales: false, changeActiveStatus: true, requireMobileNumber: false, smsAfterSave: false, autoFocusItemField: false,
  billingPrice: true, mobileScanner: true, shareInvoicesAcrossUsers: true, manualStockManage: false, priceCalculation: true, govTax: false,
  salesReturnInSales: true, itemImageOnSalesEntry: true, itemQuantityAutoSumOff: false, expenseGroupShowInExpense: false,
  trackWorkOutsideWorkingHours: true, openingTime: '10:00 AM', closingTime: '08:00 PM',
};

vi.mock('../security-api', async (original) => ({
  ...(await original<typeof import('../security-api')>()),
  projectSettingsApi: {
    get: vi.fn(async () => saved),
    save: vi.fn(async (input: ProjectSettings) => {
      saved = input;
      return saved;
    }),
  },
}));

beforeEach(() => {
  saved = { ...saved, dealerMode: false, govTax: false };
  act(() => resetProjectSettingsStore());
});

describe('Project Settings', () => {
  it('shows the saved toggles and the enabled count', async () => {
    show(<ProjectSettingsPage />);
    expect(await screen.findByText('All changes saved')).toBeInTheDocument();
    expect(screen.getByText('7 enabled')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Dealer Mode' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('switch', { name: 'Change Active Status' })).toHaveAttribute('aria-checked', 'true');
  });

  it('flips a toggle and saves it', async () => {
    const user = userEvent.setup();
    show(<ProjectSettingsPage />);
    await screen.findByText('All changes saved');

    await user.click(screen.getByRole('switch', { name: 'Dealer Mode' }));
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText('All changes saved')).toBeInTheDocument();
    expect(saved.dealerMode).toBe(true);
  });

  it('opens another tab only as a toast, leaving General selected', async () => {
    const user = userEvent.setup();
    show(<ProjectSettingsPage />);
    await screen.findByText('All changes saved');

    const tabs = within(screen.getByRole('tablist', { name: /project settings sections/i }));
    await user.click(tabs.getByRole('tab', { name: 'Tracking' }));

    expect(tabs.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true');
  });
});
