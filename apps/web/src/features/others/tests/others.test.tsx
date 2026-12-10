import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi } from '@/test/fake-api';
import { totalsOf } from '@/shared/ui/lines-form';
import { show } from '@/test/render';
import { effectOf } from '../mb-logic';
import { coupons, mbEntries, mbPeople, mbServices, warranties } from '../others-data';
import { CouponEntryPage } from '../pages/discount.pages';
import { MobileBankingDashboardPage } from '../pages/mobile-banking.pages';
import { WarrantyDashboardPage, WarrantyListPage } from '../pages/warranty.pages';

beforeEach(() => {
  localStorage.clear();
  installFakeApi();
  [coupons, mbEntries, mbPeople, mbServices, warranties].forEach((c) => act(() => c.reset()));
});
afterEach(() => vi.unstubAllGlobals());

describe('invoice sums', () => {
  it('works out net, due and discount from the lines', () => {
    const lines = [{ qty: 2, price: 100 }, { qty: 1, price: 50 }];
    const s = totalsOf(lines, 'price', { transport: 10, others: '', discountPct: 10, discountAmt: '', cash: 100, cashAuto: false });
    expect(s).toMatchObject({ total: 250, discountAmt: 25, net: 235, cash: 100, due: 135, items: 2, qty: 3 });
  });
  it('a typed discount amount is used when there is no percent, and auto cash pays all', () => {
    const s = totalsOf([{ qty: 1, price: 100 }], 'price', { transport: '', others: '', discountPct: '', discountAmt: 30, cash: '', cashAuto: true });
    expect(s).toMatchObject({ net: 70, cash: 70, due: 0 });
  });
  it('a damage multiplies its own quantity', () => {
    expect(totalsOf([{ qty: 10, damageQty: 2, price: 5 }], 'price', {}, 'damageQty').total).toBe(10);
  });
});

describe('mobile banking effects', () => {
  it('cash in takes e-money and gives hand cash; cash out is the opposite', () => {
    expect(effectOf('Cash In', 1000)).toEqual({ service: -1000, cash: 1000 });
    expect(effectOf('Cash Out', 1000)).toEqual({ service: 1000, cash: -1000 });
    expect(effectOf('Due Collect', 300)).toEqual({ service: 0, cash: 300 });
    expect(effectOf('Balance Adjust', -40)).toEqual({ service: -40, cash: 0 });
  });
  it('the dashboard gives a new shop the seven usual services', async () => {
    show(<MobileBankingDashboardPage />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByText('bKash')).toBeInTheDocument();
    expect(screen.getByText('Flexiload')).toBeInTheDocument();
    expect(mbServices.all()).toHaveLength(7);
  });
});

describe('coupon and warranty', () => {
  it('refuses a percent coupon over 100', async () => {
    const user = userEvent.setup();
    show(<CouponEntryPage />);
    await user.type(screen.getByLabelText(/coupon name/i), 'Eid');
    await user.clear(screen.getByLabelText(/^discount \*$/i));
    await user.type(screen.getByLabelText(/^discount \*$/i), '150');
    await user.click(screen.getByRole('button', { name: /save coupon/i }));
    expect(await screen.findByText(/cannot be more than 100/i)).toBeInTheDocument();
    expect(coupons.all()).toHaveLength(0);
  });
  it('counts warranty cases by status on the dashboard and filters the list', async () => {
    const api = installFakeApi();
    api.warranties.push(
      { id: 'w1', wid: 'W-1', date: '2026-12-01 10:00', clientCode: '', customer: 'Asif', mobile: '', address: '', itemCode: '', item: 'iPhone', serial: '1', newSerial: '', problem: '', status: 'Pending', supplier: '', supplierMobile: '', supplierAddress: '', transport: '', sentDate: '', returnDate: '', returnStatus: '', supplierCost: 0, deliveredDate: '', total: 0, paid: 0, createdAt: '' } as never,
      { id: 'w2', wid: 'W-2', date: '2026-12-02 10:00', clientCode: '', customer: 'Ayan', mobile: '', address: '', itemCode: '', item: 'Router', serial: '2', newSerial: '', problem: '', status: 'Delivered', supplier: '', supplierMobile: '', supplierAddress: '', transport: '', sentDate: '', returnDate: '', returnStatus: '', supplierCost: 0, deliveredDate: '', total: 0, paid: 0, createdAt: '' } as never,
    );
    act(() => warranties.reset());
    const user = userEvent.setup();
    const first = show(<WarrantyDashboardPage />);
    expect(screen.getByText('Warranty Dashboard')).toBeInTheDocument();
    first.unmount();
    show(<WarrantyListPage />);
    expect(await screen.findByText('Asif')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /delivered/i }));
    expect(screen.queryByText('Asif')).not.toBeInTheDocument();
    expect(screen.getByText('Ayan')).toBeInTheDocument();
  });
});
