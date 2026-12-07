import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastHost } from '@/shared/ui/toast';
import { balanceOf, resetClientsStore, useClientsStore, type ClientDraft } from '../clients-store';
import { AddClientPage } from '../pages/add-client.page';
import { ClientListPage } from '../pages/client-list.page';
import { MembershipCardPage } from '../pages/membership-card.page';
import { RoadSetupPage } from '../pages/road-setup.page';

const show = (ui: React.ReactElement) =>
  render(
    <MemoryRouter>
      {ui}
      <ToastHost />
    </MemoryRouter>,
  );
const s = () => useClientsStore.getState();
const draft = (): ClientDraft => ({
  name: 'New Client', type: 'Customer', category: 'Retail', mobile: '01700000000', address: '', opening: 0, creditLimit: 0, district: '', thana: '',
  marketer: '', roadId: '', note: '', active: true, bank: '', contactPerson: '', birthDate: '',
});

beforeEach(() => resetClientsStore());

describe('clients store', () => {
  it('adds a client with the next id and counts up', () => {
    const id = s().nextClientId();
    const r = s().addClient(draft());
    expect(r.ok && r.value.id).toBe(id);
    expect(s().nextClientId()).not.toBe(id);
  });
  it('needs a name, a type and a mobile of digits', () => {
    expect(s().addClient({ ...draft(), name: '' }).ok).toBe(false);
    expect(s().addClient({ ...draft(), type: '' }).ok).toBe(false);
    expect(s().addClient({ ...draft(), mobile: '' }).ok).toBe(false);
    expect(s().addClient({ ...draft(), mobile: 'abc' }).ok).toBe(false);
  });
  it('a supplier has no customer category', () => {
    const r = s().addClient({ ...draft(), type: 'Supplier' });
    expect(r.ok && r.value.category).toBe('');
  });
  it('a balance is the opening balance plus the ledger lines', () => {
    const c = s().clients.find((x) => x.opening === 500)!;
    s().addLedger({ clientId: c.id, date: '2026-12-07', kind: 'sale', ref: 'X', amount: 300 });
    s().addLedger({ clientId: c.id, date: '2026-12-07', kind: 'receipt', ref: 'Y', amount: -100 });
    expect(balanceOf(s(), c.id)).toBe(700);
  });
  it('will not delete a road that clients use', () => {
    const roadId = s().clients.find((c) => c.roadId)!.roadId;
    expect(s().removeRoad(roadId).ok).toBe(false);
  });
  it('checks a membership card', () => {
    const c = s().clients[0]!;
    const card = { cardNo: s().nextCardNo(), date: '2026-12-07', clientId: c.id, discount: 10, remarks: '', expires: '' };
    expect(s().addCard({ ...card, discount: 0 }).ok).toBe(false);
    expect(s().addCard({ ...card, discount: 101 }).ok).toBe(false);
    expect(s().addCard({ ...card, clientId: '' }).ok).toBe(false);
    expect(s().addCard({ ...card, expires: '2026-01-01' }).ok).toBe(false);
    expect(s().addCard(card).ok).toBe(true);
    expect(s().addCard({ ...card, cardNo: card.cardNo }).ok).toBe(false);
    expect(s().nextCardNo()).not.toBe(card.cardNo);
  });
});

describe('client screens', () => {
  it('lists clients and filters by the search box', async () => {
    const user = userEvent.setup();
    show(<ClientListPage />);
    expect(screen.getByText('Mijanur Rahman')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/search \(multiple\)/i), 'mijanur');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(screen.getByText('Mijanur Rahman')).toBeInTheDocument();
    expect(screen.queryByText('Kasem')).not.toBeInTheDocument();
  });
  it('submits a new client', async () => {
    const user = userEvent.setup();
    show(<AddClientPage />);
    await user.type(screen.getByLabelText(/client name/i), 'Test Person');
    await user.selectOptions(screen.getByLabelText(/client type/i), 'Customer');
    await user.type(screen.getByLabelText(/^mobile/i), '01712345678');
    await user.click(screen.getByRole('button', { name: /submit client/i }));
    expect(s().clients[0]?.name).toBe('Test Person');
  });
  it('shows an error for a missing name', async () => {
    const user = userEvent.setup();
    show(<AddClientPage />);
    await user.click(screen.getByRole('button', { name: /submit client/i }));
    expect(await screen.findByText(/client name is required/i)).toBeInTheDocument();
  });
  it('adds a road', async () => {
    const user = userEvent.setup();
    show(<RoadSetupPage />);
    await user.type(screen.getByLabelText(/^road/i), 'New Road');
    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(s().roads[0]?.name).toBe('New Road');
  });
  it('the preview follows the form and the card is issued', async () => {
    const user = userEvent.setup();
    show(<MembershipCardPage />);
    await user.type(screen.getByLabelText('Search Customer'), 'kasem');
    await user.click(await screen.findByRole('button', { name: /kasem/i }));
    await user.type(screen.getByLabelText(/^discount/i), '15');
    const preview = screen.getByLabelText('Live Preview');
    expect(preview).toHaveTextContent('Kasem');
    expect(preview).toHaveTextContent('15%');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(s().cards).toHaveLength(1);
  });
});
