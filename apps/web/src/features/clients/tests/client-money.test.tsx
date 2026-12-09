import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { show } from '@/test/render';
import { clientPayments, clientReceives, shopVisits } from '../money-data';
import { ClientPaymentPage, ClientReceivePage } from '../pages/client-money.pages';
import { ShopVisitListPage, ShopVisitPage } from '../pages/shop-visit.pages';

beforeEach(() => {
  localStorage.clear();
  [clientPayments, clientReceives, shopVisits].forEach((c) => act(() => c.reset()));
});

describe('client money and shop visits', () => {
  it('a payment and a receive need a client first', async () => {
    const user = userEvent.setup();
    const first = show(<ClientPaymentPage />);
    await user.type(screen.getByLabelText(/payment amount/i), '500');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect((await screen.findAllByText(/search client is required/i)).length).toBeGreaterThan(0);
    expect(clientPayments.all()).toHaveLength(0);
    first.unmount();
    show(<ClientReceivePage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect((await screen.findAllByText(/search client is required/i)).length).toBeGreaterThan(0);
    expect(clientReceives.all()).toHaveLength(0);
  });

  it('records a visit to a new shop and lists it', async () => {
    const user = userEvent.setup();
    const first = show(<ShopVisitPage />);
    await user.click(screen.getByRole('button', { name: 'New', pressed: false }));
    await user.type(screen.getByLabelText(/client \/ shop name/i), 'Rahim Store');
    await user.type(screen.getByLabelText(/visit purpose/i), 'Show the new price list');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(shopVisits.all()[0]).toMatchObject({ name: 'Rahim Store', clientType: 'New', purpose: 'Show the new price list', clientCode: '' });
    first.unmount();
    show(<ShopVisitListPage />);
    expect(screen.getByText('Rahim Store')).toBeInTheDocument();
  });

  it('a visit needs a shop name', async () => {
    const user = userEvent.setup();
    show(<ShopVisitPage />);
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText(/client \/ shop name is required/i)).toBeInTheDocument();
    expect(shopVisits.all()).toHaveLength(0);
  });
});
