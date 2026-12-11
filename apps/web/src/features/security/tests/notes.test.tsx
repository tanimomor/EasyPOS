import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { notes } from '../notes-data';
import { NotesPage } from '../pages/notes.page';

let api: FakeApi;
beforeEach(() => {
  localStorage.clear();
  api = installFakeApi();
  act(() => notes.reset());
});
afterEach(() => vi.unstubAllGlobals());

describe('notes', () => {
  it('adds a note from the modal, and it shows under Others', async () => {
    const user = userEvent.setup();
    show(<NotesPage />);
    await user.click(screen.getByRole('button', { name: /add note/i }));
    await user.type(screen.getByLabelText('Title'), 'Office');
    await user.type(screen.getByLabelText('Note'), 'Call the supplier');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText('Office')).toBeInTheDocument();
    expect(screen.getByText('Call the supplier')).toBeInTheDocument();
  });

  it('pins a note, which moves it to the Pinned section, then unpins it', async () => {
    const user = userEvent.setup();
    api.notes.push({ id: 'n1', title: 'Office', body: '', pinned: false, archived: false, trashed: false, createdAt: '', updatedAt: '' });
    show(<NotesPage />);
    await screen.findByText('Office');
    await user.click(screen.getByRole('button', { name: /^pin office$/i }));
    await screen.findByRole('heading', { name: 'Pinned' });
    await user.click(screen.getByRole('button', { name: /^unpin office$/i }));
    expect(screen.queryByRole('heading', { name: 'Pinned' })).not.toBeInTheDocument();
  });

  it('moves a note to Trash, then deletes it for good', async () => {
    const user = userEvent.setup();
    api.notes.push({ id: 'n1', title: 'Old note', body: '', pinned: false, archived: false, trashed: false, createdAt: '', updatedAt: '' });
    show(<NotesPage />);
    await screen.findByText('Old note');
    await user.click(screen.getByRole('button', { name: /move old note to trash/i }));
    expect(screen.queryByText('Old note')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Trash' }));
    await screen.findByText('Old note');
    await user.click(screen.getByRole('button', { name: /delete old note forever/i }));
    expect(screen.queryByText('Old note')).not.toBeInTheDocument();
    expect(api.notes).toHaveLength(0);
  });

  it('filters by the search box', async () => {
    const user = userEvent.setup();
    api.notes.push(
      { id: 'n1', title: 'Office', body: '', pinned: false, archived: false, trashed: false, createdAt: '', updatedAt: '' },
      { id: 'n2', title: 'Groceries', body: '', pinned: false, archived: false, trashed: false, createdAt: '', updatedAt: '' },
    );
    show(<NotesPage />);
    await screen.findByText('Office');
    await user.type(screen.getByLabelText('Search notes'), 'grocer');
    expect(screen.queryByText('Office')).not.toBeInTheDocument();
    expect(screen.getByText('Groceries')).toBeInTheDocument();
  });
});
