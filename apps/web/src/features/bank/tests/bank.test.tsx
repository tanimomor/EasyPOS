import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { show } from '@/test/render';
import { bankBalance, bankCharges, bankPayments, bankReceives, banks, pendingChecks } from '../bank-data';
import { BankEntryPage } from '../pages/bank-entry.page';
import { BankChargePage, BankPaymentPage } from '../pages/bank-move.pages';
import { PendingCheckEntryPage } from '../pages/check.pages';

beforeEach(() => {
  localStorage.clear();
  [banks, bankPayments, bankReceives, bankCharges, pendingChecks].forEach((c) => act(() => c.reset()));
});

describe('bank screens', () => {
  it('saves a bank and needs its account number', async () => {
    const user = userEvent.setup();
    show(<BankEntryPage />);
    await user.type(screen.getByLabelText(/^account name/i), 'MTB Bank');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/account no .* is required/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/account no/i), '545454');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(banks.all()[0]).toMatchObject({ accountName: 'MTB Bank', accountNo: '545454', active: true });
  });

  it('a bank balance is its opening plus receives, minus payments and charges', () => {
    const bank = { id: 'b', opening: 1000 } as never;
    const move = (amount: number) => ({ bankId: 'b', amount }) as never;
    expect(bankBalance(bank, [move(500)], [move(200)], [move(50)])).toBe(1250);
  });

  it('pays from a bank and keeps the record', async () => {
    act(() => {
      banks.useRows.getState().add({ type: 'Bank/Card', accountName: 'Sonali', accountNo: '55', address: 'Feni', opening: 100, active: true } as never);
    });
    const user = userEvent.setup();
    show(<BankPaymentPage />);
    await user.selectOptions(screen.getByLabelText(/^search/i), banks.all()[0]!.id);
    await user.type(screen.getByLabelText(/payment amount/i), '40');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(bankPayments.all()[0]).toMatchObject({ bankName: 'Sonali', amount: 40, payMode: 'Cash' });
  });

  it('refuses a bank charge of nothing', async () => {
    const user = userEvent.setup();
    show(<BankChargePage />);
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText(/bank account is required/i)).toBeInTheDocument();
    expect(bankCharges.all()).toHaveLength(0);
  });

  it('adds a pending check voucher from the entry screen', async () => {
    const user = userEvent.setup();
    show(<PendingCheckEntryPage />);
    await user.click(screen.getByRole('button', { name: 'New Voucher' }));
    await user.type(screen.getByLabelText(/^name/i), 'Asif');
    await user.type(screen.getByLabelText(/check no/i), '0128784');
    await user.type(screen.getByLabelText(/^amount/i), '300000');
    await user.click(screen.getByRole('button', { name: /save voucher/i }));
    expect(pendingChecks.all()[0]).toMatchObject({ name: 'Asif', checkNo: '0128784', amount: 300000, type: 'Receive' });
    expect(await screen.findByText('Asif')).toBeInTheDocument();
  });
});
