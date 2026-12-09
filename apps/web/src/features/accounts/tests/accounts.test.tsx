import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { accountItems, cashAdjustments, expenses, incomes } from '../accounts-data';
import { CashCountPage } from '../pages/cash-count.page';
import { ExpenseAutoSettingsPage, IncomeItemsSetupPage } from '../pages/items-setup.pages';
import { IncomeEntryPage } from '../pages/voucher.pages';

let api: FakeApi;
beforeEach(() => {
  localStorage.clear();
  api = installFakeApi();
  [accountItems, incomes, expenses, cashAdjustments].forEach((c) => act(() => c.reset()));
});
afterEach(() => vi.unstubAllGlobals());

describe('accounts screens', () => {
  it('saves an income head, then makes an income from it and adds up the lines', async () => {
    const user = userEvent.setup();
    const first = show(<IncomeItemsSetupPage />);
    await user.type(screen.getByLabelText(/^item name/i), 'Keyboard Sell');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(accountItems.all()[0]).toMatchObject({ name: 'Keyboard Sell', type: 'Income', active: true });
    first.unmount();

    show(<IncomeEntryPage />);
    await user.selectOptions(screen.getByLabelText('Search Items'), accountItems.all()[0]!.id);
    await user.type(screen.getByLabelText('Amount'), '150');
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    await user.selectOptions(screen.getByLabelText('Search Items'), accountItems.all()[0]!.id);
    await user.type(screen.getByLabelText('Amount'), '50');
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getByLabelText('Total Amount')).toHaveValue('200.00');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(incomes.all()[0]).toMatchObject({ total: 200, payType: 'Cash' });
    expect(incomes.all()[0]!.lines).toHaveLength(2);
  });

  it('auto settings make the month once only', async () => {
    act(() => {
      accountItems.useRows.getState().add({ itemId: 1, name: 'Shop Rent', type: 'Expense', amount: 4000, active: true, auto: true } as never);
      accountItems.useRows.getState().add({ itemId: 2, name: 'Tea', type: 'Expense', amount: 10, active: true, auto: false } as never);
    });
    const user = userEvent.setup();
    show(<ExpenseAutoSettingsPage />);
    await user.click(screen.getByRole('button', { name: /run auto settings now/i }));
    expect(expenses.all()).toHaveLength(1);
    expect(expenses.all()[0]).toMatchObject({ total: 4000, itemNames: 'Shop Rent' });
    await user.click(screen.getByRole('button', { name: /run auto settings now/i }));
    expect(expenses.all()).toHaveLength(1);
  });

  it('cash count adds the notes and compares with the cash book', async () => {
    const today = new Date().toISOString().slice(0, 10);
    api.vouchers.push(
      { id: 'i1', invoice: 'IN-1', direction: 'income', date: today, invoiceType: '', payType: 'Cash', bankName: '', note: '', cash: 0, total: 100000, itemNames: '', lines: [], entry: 'Demo', createdAt: today } as never,
      { id: 'e1', invoice: 'E-1', direction: 'expense', date: today, invoiceType: '', payType: 'Cash', bankName: '', note: '', cash: 0, total: 30000, itemNames: '', lines: [], entry: 'Demo', createdAt: today } as never,
      { id: 'e2', invoice: 'E-2', direction: 'expense', date: today, invoiceType: '', payType: 'Bank', bankName: '', note: '', cash: 0, total: 99900, itemNames: '', lines: [], entry: 'Demo', createdAt: today } as never,
    );
    const user = userEvent.setup();
    show(<CashCountPage />);
    await user.type(screen.getByLabelText('৳500'), '1');
    await user.type(screen.getByLabelText('৳100'), '2');
    expect(screen.getByText('৳700.00', { selector: 'span' })).toBeInTheDocument();
    expect(await screen.findByText('Cash in Hand (Software)')).toBeInTheDocument();
    expect(screen.getByText('Cash in Hand (Software)').parentElement).toHaveTextContent('৳700.00');
    expect(screen.getByText('Difference (Count - Software)').parentElement).toHaveTextContent('0.00');
  });
});
