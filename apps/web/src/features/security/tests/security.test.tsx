import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '@/features/auth/auth-store';
import { show } from '@/test/render';
import { ChangePasswordPage } from '../pages/change-password.page';
import { BranchInfoPage } from '../pages/branch-info.page';
import { HelpCenterPage } from '../pages/help-center.page';
import { resetBranchInfoStore } from '../security-data';

let saved = { branchId: 'SH-RAHIM-STORE', name: '', mobile: '', address: '', logoUrl: '' };
const USER = { id: 'u1', name: 'Rahim', email: 'owner@example.com', role: 'owner', status: 'active', createdAt: '', customLoginId: null } as const;
const accountSecurity = vi.hoisted(() => ({
  changePassword: vi.fn(async () => undefined),
  setLoginId: vi.fn(async (input: { customLoginId: string }) => ({ id: 'u1', customLoginId: input.customLoginId })),
  removeLoginId: vi.fn(async () => ({ id: 'u1', customLoginId: null })),
}));
vi.mock('../security-api', async (original) => ({
  ...(await original<typeof import('../security-api')>()),
  branchInfoApi: {
    get: vi.fn(async () => saved),
    save: vi.fn(async (input) => {
      saved = { ...saved, ...input };
      return saved;
    }),
  },
  accountSecurityApi: accountSecurity,
}));

beforeEach(() => {
  localStorage.clear();
  saved = { branchId: 'SH-RAHIM-STORE', name: '', mobile: '', address: '', logoUrl: '' };
  act(() => resetBranchInfoStore());
  act(() => useAuth.setState({ user: { ...USER } }));
  accountSecurity.changePassword.mockClear();
  accountSecurity.setLoginId.mockClear();
  accountSecurity.removeLoginId.mockClear();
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

  it('updates the password once the new one meets every rule and the confirmation matches', async () => {
    const user = userEvent.setup();
    show(<ChangePasswordPage />);
    await user.type(screen.getByLabelText('Current Password'), 'old-pass');
    await user.type(screen.getByLabelText('New Password'), 'a1!');
    await user.click(screen.getByRole('button', { name: /update password/i }));
    expect(await screen.findByText(/does not meet all the requirements/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText('New Password'), 'bcd');
    await user.type(screen.getByLabelText('Confirm New Password'), 'a1!bcd');
    await user.click(screen.getByRole('button', { name: /update password/i }));
    expect(accountSecurity.changePassword).toHaveBeenCalledWith({ currentPassword: 'old-pass', newPassword: 'a1!bcd' });
    await screen.findByText('Ready');
  });

  it('sets a custom login ID from the modal, and can remove it again', async () => {
    const user = userEvent.setup();
    show(<ChangePasswordPage />);
    await user.click(screen.getByRole('button', { name: /setup custom login id/i }));
    await user.type(screen.getByLabelText('Custom Login ID'), 'owner-id');
    await user.type(screen.getByLabelText('Confirm Password'), 'my-password');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(accountSecurity.setLoginId).toHaveBeenCalledWith({ customLoginId: 'owner-id', password: 'my-password' });
    expect(useAuth.getState().user?.customLoginId).toBe('owner-id');

    await user.click(screen.getByRole('button', { name: /setup custom login id/i }));
    await user.click(screen.getByRole('button', { name: /^remove$/i }));
    expect(accountSecurity.removeLoginId).toHaveBeenCalled();
    expect(useAuth.getState().user?.customLoginId).toBeNull();
  });
});
