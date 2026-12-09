import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { show } from '@/test/render';
import { BranchInfoPage } from '../pages/branch-info.page';
import { HelpCenterPage } from '../pages/help-center.page';
import { resetBranchInfoStore } from '../security-data';

let saved = { branchId: 'SH-RAHIM-STORE', name: '', mobile: '', address: '', logoUrl: '' };
vi.mock('../security-api', async (original) => ({
  ...(await original<typeof import('../security-api')>()),
  branchInfoApi: {
    get: vi.fn(async () => saved),
    save: vi.fn(async (input) => {
      saved = { ...saved, ...input };
      return saved;
    }),
  },
}));

beforeEach(() => {
  localStorage.clear();
  saved = { branchId: 'SH-RAHIM-STORE', name: '', mobile: '', address: '', logoUrl: '' };
  act(() => resetBranchInfoStore());
});

describe('security screens', () => {
  it('branch information reads its ID once, keeps it, and saves the name', async () => {
    const user = userEvent.setup();
    show(<BranchInfoPage />);
    const id = (await screen.findByLabelText(/branch id/i)) as HTMLInputElement;
    expect(id.value).toBe('SH-RAHIM-STORE');
    expect(id).toHaveAttribute('readonly');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/branch name is required/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Branch Name'), 'Sorol Hisab');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    await screen.findByText('All changes saved');
    expect(saved).toMatchObject({ name: 'Sorol Hisab', branchId: id.value });
  });

  it('the help center filters its topics', async () => {
    const user = userEvent.setup();
    show(<HelpCenterPage />);
    expect(screen.getByText('Create Item')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Search help topics'), 'gift');
    expect(screen.getByText('Gift Card')).toBeInTheDocument();
    expect(screen.queryByText('Create Item')).not.toBeInTheDocument();
  });
});
