import { ArrowDownNarrowWide, ArrowUpNarrowWide, ChevronDown, ChevronUp, CircleCheck, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { messageOf } from '@/shared/api/http';
import { toastError } from '@/shared/ui/toast';
import { useSoftwareUpdates, type SoftwareUpdate } from '../security-data';

const toneOf = (priority: SoftwareUpdate['priority']) => (priority === 'High' ? 'pill--red' : 'pill--neutral');

function UpdateCard({ update, expanded, onToggle, onMarkRead }: { update: SoftwareUpdate; expanded: boolean; onToggle: () => void; onMarkRead: () => void }) {
  return (
    <div className="card" style={{ marginLeft: 'var(--space-7)' }}>
      <div className="card__body stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <span className={`pill ${toneOf(update.priority)}`}>{update.priority.toUpperCase()}</span>
            {update.read && (
              <span className="pill pill--blue">
                <CircleCheck size={12} aria-hidden="true" /> Read
              </span>
            )}
            <span className="muted">{new Date(update.publishedAt).toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
          </div>
          <Button small variant="outline" aria-label={expanded ? `Collapse #${update.number}` : `Expand #${update.number}`} onClick={onToggle} icon={expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />} />
        </div>
        {expanded ? (
          <>
            <div>
              <strong>{update.title}</strong>
              <p className="muted">{update.body}</p>
            </div>
            {!update.read && (
              <Button small variant="soft" icon={<CircleCheck size={14} aria-hidden="true" />} onClick={onMarkRead}>
                Mark as read
              </Button>
            )}
          </>
        ) : (
          <strong>{update.title}</strong>
        )}
      </div>
    </div>
  );
}

/** Software Updates: real release notes from this project's own commit history, each shop reading and dismissing them on its own. */
export function SoftwareUpdatesPage() {
  const { updates, markRead, markAllRead } = useSoftwareUpdates();
  const [newestFirst, setNewestFirst] = useState(true);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const sorted = updates ? [...updates].sort((a, b) => (newestFirst ? b.number - a.number : a.number - b.number)) : [];
  const unread = updates ? updates.filter((u) => !u.read).length : 0;
  const toggle = (id: string) =>
    setCollapsedIds((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const doMarkRead = (id: string) => void markRead(id).catch((err) => toastError(messageOf(err)));
  const doMarkAllRead = () => void markAllRead().catch((err) => toastError(messageOf(err)));

  return (
    <>
      <PageHeader
        title="Software Updates"
        description="Track all software updates at a glance."
        actions={
          <>
            <span className="pill pill--neutral">{updates?.length ?? 0}</span>
            <span className="pill pill--yellow">{unread} new</span>
            <span className="pill pill--green">{(updates?.length ?? 0) - unread} read</span>
          </>
        }
      />
      {!updates ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Button variant="outline" small icon={newestFirst ? <ArrowDownNarrowWide size={14} aria-hidden="true" /> : <ArrowUpNarrowWide size={14} aria-hidden="true" />} onClick={() => setNewestFirst((n) => !n)}>
              {newestFirst ? 'Newest first' : 'Oldest first'}
            </Button>
            <span className="row">
              <Button small onClick={() => setCollapsedIds(new Set())}>
                Expand
              </Button>
              <Button small onClick={() => setCollapsedIds(new Set(updates.map((u) => u.id)))}>
                Collapse
              </Button>
              <Button small variant="dark" icon={<ListChecks size={14} aria-hidden="true" />} disabled={unread === 0} onClick={doMarkAllRead}>
                Dismiss all
              </Button>
            </span>
          </div>
          <div className="stack">
            {sorted.map((u) => (
              <UpdateCard key={u.id} update={u} expanded={!collapsedIds.has(u.id)} onToggle={() => toggle(u.id)} onMarkRead={() => doMarkRead(u.id)} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
