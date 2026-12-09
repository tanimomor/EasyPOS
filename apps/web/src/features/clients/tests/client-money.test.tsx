import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { show } from '@/test/render';
import { shopVisits } from '../money-data';
import { ClientPaymentListPage, ClientPaymentPage, ClientReceivePage } from '../pages/client-money.pages';
import { ShopVisitListPage, ShopVisitPage } from '../pages/shop-visit.pages';

vi.mock('../clients-api', async (original) => {
  const real = await original<typeof import('../clients-api')>();
  const money = () => ({
    list: vi.fn(async () => ({ items: [{ id: 'm1', invoiceNo: 'CP-202612.1.1', date: '2026-12-08', clientId: 'c1', clientCode: 'C-1', clientName: 'Walton', mobile: '0171', payMode: 'Cash', amount: 120000, discount: 0, remarks: '', sms: false, entry: 'Demo', createdAt: '' }], total: 1, page: 1, limit: 10, pages: 1 })),
    nextInvoice: vi.fn(async () => 'CP-202612.2.1'),
    create: vi.fn(),
  });
  const shopVisitsApi = {
    list: vi.fn(async () => ({ items: [], total: 0, page: 1, limit: 100, pages: 1 })),
    create: vi.fn(async (d) => ({ ...d, id: 'sv1', entry: 'Demo', createdAt: '' })),
    update: vi.fn(),
    remove: vi.fn(),
  };
  return { ...real, clientPaymentsApi: money(), clientReceivesApi: money(), shopVisitsApi };
});
import { clientPaymentsApi, clientReceivesApi } from '../clients-api';

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  act(() => shopVisits.reset());
});

describe('client payment and receive', () => {
  it('both need a client before they ask the server', async () => {
    const user = userEvent.setup();
    const first = show(<ClientPaymentPage />);
    await waitFor(() => expect(screen.getByLabelText(/invoice no/i)).toHaveValue('CP-202612.2.1'));
    await user.type(screen.getByLabelText(/payment amount/i), '500');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect((await screen.findAllByText(/search client is required/i)).length).toBeGreaterThan(0);
    expect(clientPaymentsApi.create).not.toHaveBeenCalled();
    first.unmount();
    show(<ClientReceivePage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect((await screen.findAllByText(/search client is required/i)).length).toBeGreaterThan(0);
    expect(clientReceivesApi.create).not.toHaveBeenCalled();
  });

  it('the list shows what the server has, with the amount in taka', async () => {
    show(<ClientPaymentListPage />);
    expect(await screen.findByText('Walton')).toBeInTheDocument();
    expect(screen.getByText('1,200.00')).toBeInTheDocument();
    expect(screen.getByText('CP-202612.1.1')).toBeInTheDocument();
  });
});

describe('shop visits', () => {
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
