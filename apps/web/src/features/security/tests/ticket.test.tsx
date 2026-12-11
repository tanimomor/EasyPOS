import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { tickets } from '../tickets-data';
import { TicketListPage, TicketPage } from '../pages/ticket.pages';

let api: FakeApi;
beforeEach(() => {
  localStorage.clear();
  api = installFakeApi();
  act(() => tickets.reset());
});
afterEach(() => vi.unstubAllGlobals());

describe('ticket entry and list', () => {
  it('submits a ticket with its defaults, and it shows in the list', async () => {
    const user = userEvent.setup();
    const first = show(<TicketPage />);
    await user.type(screen.getByLabelText(/^subject/i), 'Cannot print invoices');
    await user.type(screen.getByLabelText(/^description/i), 'The printer shows a blank page.');
    await user.click(screen.getByRole('button', { name: /^submit ticket$/i }));
    expect(tickets.all()[0]).toMatchObject({ subject: 'Cannot print invoices', category: 'Other', status: 'Open', replied: false });
    first.unmount();

    show(<TicketListPage />);
    expect(await screen.findByText('Cannot print invoices')).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();
  });

  it('requires a subject and a description', async () => {
    const user = userEvent.setup();
    show(<TicketPage />);
    await user.click(screen.getByRole('button', { name: /^submit ticket$/i }));
    expect(await screen.findByText(/subject is required/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^subject/i), 'x');
    await user.click(screen.getByRole('button', { name: /^submit ticket$/i }));
    expect(await screen.findByText(/description is required/i)).toBeInTheDocument();
  });

  it('opens the view modal for a ticket', async () => {
    const user = userEvent.setup();
    api.tickets.push({ id: 'tk1', ticketId: 'TI-00001', category: 'Billing', subject: 'Invoice total is wrong', description: 'The total does not match the items.', attachments: [], status: 'Open', replied: false, entry: 'Demo', createdAt: '' });
    show(<TicketListPage />);
    await screen.findByText('Invoice total is wrong');
    await user.click(screen.getByRole('button', { name: /view ti-00001/i }));
    const modal = screen.getByRole('dialog');
    expect(within(modal).getByText('The total does not match the items.')).toBeInTheDocument();
  });
});
