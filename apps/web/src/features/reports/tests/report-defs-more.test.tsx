import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { resetReportPins } from '../pins-store';
import { ReportsRoutes } from '../reports-routes';

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
  resetReportPins();
});
afterEach(() => vi.unstubAllGlobals());

const open = (path: string) =>
  show(
    <Routes>
      {ReportsRoutes()}
      <Route path="*" element={null} />
    </Routes>,
    path,
  );

const total = (label: string) => within(screen.getByLabelText('Totals')).getByText(label).nextElementSibling?.textContent;

describe('the newly added reports', () => {
  it('shows client payments between two dates', async () => {
    api.clientPayments.push({
      id: 'm1', invoiceNo: 'CP-202612.1.1', date: '2026-12-08', clientId: 'c1', clientCode: 'C-1', clientName: 'Walton',
      mobile: '0171', payMode: 'Cash', amount: 120000, discount: 0, remarks: 'Full payment', sms: false, entry: 'Demo', createdAt: '',
    });
    const user = userEvent.setup();
    open('/reports/client-payment');
    await screen.findByText('Walton');
    await user.clear(screen.getByLabelText('From Date'));
    await user.type(screen.getByLabelText('From Date'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(await screen.findByText('Full payment')).toBeInTheDocument();
    expect(total('Amount')).toBe('1,200.00');
  });

  it('shows every bank account with its balance now', async () => {
    api.banks.push({ id: 'bk1', type: 'Bank/Card', group: '', accountName: 'Dutch Bangla', accountNo: '001122', address: '', knownPerson: '', designation: '', mobile: '', opening: 50000, isDefault: false, active: true, balance: 0, entry: 'Demo', createdAt: '' });
    open('/reports/bank');
    expect(await screen.findByText('Dutch Bangla')).toBeInTheDocument();
    expect(total('Balance')).toBe('500.00');
  });

  it('shows the asset register with its book value', async () => {
    api.assets.push({
      id: 'as1', code: 'AST-0001', invoice: 'ASP-202612.1.1', name: 'Office Chair', category: 'Furniture', qty: 1, brand: '', serial: '',
      purchaseDate: '2026-12-01', responsible: '', location: '', payMode: 'Cash', cost: 500000, depreciation: 0, salvage: 0, remarks: '',
      photo: '', document: '', status: 'Active', bookValue: 500000, entry: 'Demo', createdAt: '',
    });
    open('/reports/asset');
    expect(await screen.findByText('Office Chair')).toBeInTheDocument();
    expect(total('Book Value')).toBe('5,000.00');
  });
});
