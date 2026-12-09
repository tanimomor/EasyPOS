import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { show } from '@/test/render';
import { BranchInfoPage } from '../pages/branch-info.page';
import { HelpCenterPage } from '../pages/help-center.page';
import { branches } from '../security-data';

beforeEach(() => {
  localStorage.clear();
  act(() => branches.reset());
});

describe('security screens', () => {
  it('branch information makes its ID once, keeps it, and saves the name', async () => {
    const user = userEvent.setup();
    show(<BranchInfoPage />);
    const id = (await screen.findByLabelText(/branch id/i)) as HTMLInputElement;
    expect(id.value).toMatch(/^SH-BR/);
    expect(id).toHaveAttribute('readonly');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/branch name is required/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Branch Name'), 'Sorol Hisab');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(branches.all()).toHaveLength(1);
    expect(branches.all()[0]).toMatchObject({ name: 'Sorol Hisab', branchId: id.value });
    expect(screen.getByText('All changes saved')).toBeInTheDocument();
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
