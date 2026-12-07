import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { AddClientPage } from '../pages/add-client.page';
import { ClientListPage } from '../pages/client-list.page';
import { MembershipCardPage } from '../pages/membership-card.page';
import { RoadSetupPage } from '../pages/road-setup.page';
import { resetRoadsStore } from '../roads-store';
import { resetListOptionsStore } from '@/shared/lib/list-options-store';

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
  resetRoadsStore();
  resetListOptionsStore();
});
afterEach(() => vi.unstubAllGlobals());

describe('client screens', () => {
  it('lists clients and asks the server for what is searched', async () => {
    const user = userEvent.setup();
    show(<ClientListPage />);
    expect(await screen.findByText('Hikvision BD')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/search \(multiple\)/i), 'kasem');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await waitFor(() => expect(screen.queryByText('Hikvision BD')).not.toBeInTheDocument());
    expect(screen.getByText('Kasem')).toBeInTheDocument();
  });

  it('submits a new client, with money in poisha', async () => {
    const user = userEvent.setup();
    show(<AddClientPage />);
    await user.type(screen.getByLabelText(/client name/i), 'Test Person');
    await user.selectOptions(screen.getByLabelText(/client type/i), 'Customer');
    await user.type(screen.getByLabelText(/^mobile/i), '01712345678');
    await user.type(screen.getByLabelText('Credit Limit'), '500');
    await user.click(screen.getByRole('button', { name: /submit client/i }));
    expect(await screen.findByText(/test person added as/i)).toBeInTheDocument();
    expect(api.trade.clients[0]).toMatchObject({ name: 'Test Person', type: 'customer', creditLimit: 50000 });
  });

  it('"+ Create new" adds a name, chooses it and keeps what was typed', async () => {
    const user = userEvent.setup();
    show(<AddClientPage />);
    await user.type(screen.getByLabelText(/client name/i), 'Half Typed');
    await user.selectOptions(screen.getByLabelText('Marketer Name'), '+ Create new');
    await user.type(screen.getByLabelText(/^Marketer Name \*/), 'Akash{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Marketer Name')).toHaveValue('Akash'));
    expect(screen.getByLabelText(/client name/i)).toHaveValue('Half Typed');

    await user.selectOptions(screen.getByLabelText('Client Road'), '+ Create new');
    await user.type(screen.getByLabelText(/^Road Name/), 'New Road{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Client Road')).toHaveDisplayValue('New Road'));
    expect(screen.getByLabelText('Marketer Name')).toHaveValue('Akash');
  });

  it('shows what the server says is wrong', async () => {
    const user = userEvent.setup();
    show(<AddClientPage />);
    await user.click(screen.getByRole('button', { name: /submit client/i }));
    expect(await screen.findByText(/client name is required/i)).toBeInTheDocument();
  });

  it('adds a road', async () => {
    const user = userEvent.setup();
    show(<RoadSetupPage />);
    expect(await screen.findByText('Trunk Road')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^road/i), 'New Road');
    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(await screen.findByRole('button', { name: 'New Road' })).toBeInTheDocument();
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
    await waitFor(() => expect(api.trade.cards).toHaveLength(1));
  });
});
