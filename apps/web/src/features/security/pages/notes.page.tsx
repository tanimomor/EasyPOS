import { Archive, ArchiveRestore, Pin, PinOff, Plus, Search, StickyNote, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { notes, type Note } from '../notes-data';

const TABS = ['All', 'Pinned', 'Archived', 'Trash'] as const;
type Tab = (typeof TABS)[number];

const matchesTab = (n: Note, tab: Tab) => {
  if (tab === 'Trash') return n.trashed;
  if (n.trashed) return false;
  if (tab === 'Pinned') return n.pinned && !n.archived;
  if (tab === 'Archived') return n.archived;
  return !n.archived;
};

/** Sorol Note: quick personal notes, with pin, archive and trash. */
export function NotesPage() {
  const rows = notes.useRows((s) => s.rows);
  const [tab, setTab] = useState<Tab>('All');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Note | 'new' | null>(null);

  const q = search.trim().toLowerCase();
  const visible = rows.filter((n) => matchesTab(n, tab) && (!q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)));
  const pinned = tab === 'All' ? visible.filter((n) => n.pinned) : [];
  const others = tab === 'All' ? visible.filter((n) => !n.pinned) : visible;

  return (
    <>
      <PageHeader title="Manage your notes" description="Quick notes for the shop: pin what matters, archive the rest." guide />
      <div className="row" style={{ gap: 10 }}>
        <div className="input-group" style={{ maxWidth: 320 }}>
          <input className="input" placeholder="Search notes" aria-label="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} />
          <span className="input-addon">
            <Search size={15} aria-hidden="true" />
          </span>
        </div>
        <div className="dtabs" role="tablist" aria-label="Note tabs">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {pinned.length > 0 && (
        <section className="stack">
          <h2 className="muted" style={{ fontSize: 'var(--text-small)', textTransform: 'uppercase' }}>
            Pinned
          </h2>
          <div className="grid grid--3">
            {pinned.map((n) => (
              <NoteCard key={n.id} note={n} pinnedStyle onEdit={() => setEditing(n)} />
            ))}
          </div>
        </section>
      )}

      <section className="stack">
        {tab === 'All' && pinned.length > 0 && (
          <h2 className="muted" style={{ fontSize: 'var(--text-small)', textTransform: 'uppercase' }}>
            Others
          </h2>
        )}
        {others.length === 0 && pinned.length === 0 && <p className="muted">No notes here yet.</p>}
        <div className="grid grid--3">
          {others.map((n) => (
            <NoteCard key={n.id} note={n} onEdit={() => setEditing(n)} />
          ))}
        </div>
      </section>

      <Button
        variant="violet"
        icon={<Plus size={18} />}
        aria-label="Add note"
        style={{ position: 'fixed', right: 24, bottom: 24, borderRadius: '50%', width: 52, height: 52, padding: 0 }}
        onClick={() => setEditing('new')}
      />

      {editing && <NoteModal note={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function NoteCard({ note, pinnedStyle, onEdit }: { note: Note; pinnedStyle?: boolean; onEdit: () => void }) {
  return (
    <article className="card" style={pinnedStyle ? { background: 'var(--wash-yellow)' } : undefined}>
      <div className="card__body stack" style={{ cursor: 'pointer' }} onClick={onEdit}>
        <strong className="row" style={{ gap: 6 }}>
          <StickyNote size={14} aria-hidden="true" /> {note.title}
        </strong>
        {note.body && <p className="muted" style={{ whiteSpace: 'pre-wrap' }}>{note.body}</p>}
      </div>
      <div className="row card__body" style={{ justifyContent: 'flex-end', gap: 4, paddingTop: 0 }}>
        {!note.trashed && (
          <Button
            small
            variant="outline"
            icon={note.pinned ? <PinOff size={14} /> : <Pin size={14} />}
            aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
            onClick={() => notes.useRows.getState().update(note.id, { pinned: !note.pinned })}
          />
        )}
        {!note.trashed && (
          <Button
            small
            variant="outline"
            icon={note.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
            aria-label={note.archived ? `Unarchive ${note.title}` : `Archive ${note.title}`}
            onClick={() => notes.useRows.getState().update(note.id, { archived: !note.archived })}
          />
        )}
        <Button
          small
          variant="outline"
          icon={<Trash2 size={14} />}
          aria-label={note.trashed ? `Delete ${note.title} forever` : `Move ${note.title} to trash`}
          onClick={() => (note.trashed ? notes.useRows.getState().remove(note.id) : notes.useRows.getState().update(note.id, { trashed: true }))}
        />
      </div>
    </article>
  );
}

function NoteModal({ note, onClose }: { note: Note | null; onClose: () => void }) {
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');

  const save = () => {
    if (!title.trim()) return toastError('Title is required.');
    if (note) notes.useRows.getState().update(note.id, { title: title.trim(), body });
    else notes.useRows.getState().add({ title: title.trim(), body, pinned: false, archived: false, trashed: false });
    onClose();
  };

  return (
    <Modal
      title={note ? 'Edit Note' : 'Add Note'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="violet" onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="stack">
        <Field label="Title">{(id) => <TextInput id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="Note">{(id) => <textarea id={id} className="input" rows={6} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
      </div>
    </Modal>
  );
}
