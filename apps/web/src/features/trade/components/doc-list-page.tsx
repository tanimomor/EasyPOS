import { Eye, Plus, Printer } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { formatDate, formatFixed } from '@/shared/lib/format';
import { Button, ButtonLink } from '@/shared/ui/button';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { inRange, ListFilters, NO_FILTER, type Applied } from '@/shared/ui/list-filters';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { printDoc } from '../doc-html';
import { useTradeStore } from '../trade-store';
import type { Doc, DocKind } from '../types';
import { DocViewModal } from './doc-view-modal';

/** Column makers the lists share. */
export const col = {
  index: (): Column<Doc> => ({ header: '#', cell: (_d, n) => <span className="muted">{n + 1}</span> }),
  text: (header: string, get: (d: Doc) => string, opts: Partial<Column<Doc>> = {}): Column<Doc> => ({ header, cell: (d) => get(d), text: get, ...opts }),
  muted: (header: string, get: (d: Doc) => string): Column<Doc> => ({ header, cell: (d) => <span className="muted">{get(d)}</span>, text: get }),
  date: (): Column<Doc> => ({ header: 'Date', cell: (d) => <span className="date-red">{formatDate(d.date)}</span>, text: (d) => formatDate(d.date) }),
  ref: (header = 'Ref.'): Column<Doc> => ({ header, cell: (d) => <span className="code">{d.invoiceNo}</span>, text: (d) => d.invoiceNo }),
  money: (header: string, get: (d: Doc) => number): Column<Doc> => ({ header, numeric: true, cell: (d) => formatFixed(get(d)) }),
  qty: (header: string, get: (d: Doc) => number): Column<Doc> => ({ header, numeric: true, cell: (d) => get(d) }),
  status: (): Column<Doc> => ({
    header: 'Status',
    cell: (d) => <span className={d.status === 'Pending' || d.status === 'Hold' ? 'badge badge--held' : 'badge badge--green'}>{d.status}</span>,
    text: (d) => d.status,
  }),
  entry: (): Column<Doc> => ({ header: 'Entry', cell: (d) => <span className="muted">{d.entry}</span>, text: (d) => d.entry }),
};

export const qtyOf = (d: Doc) => d.lines.reduce((a, l) => a + l.qty, 0);

interface Props {
  kind: DocKind;
  title: string;
  description: string;
  brandTitle?: boolean;
  breadcrumb?: Array<{ label: string; to?: string }>;
  addLabel: string;
  addTo: string;
  placeholder: string;
  submitLabel?: string;
  showAll?: boolean;
  reset?: boolean;
  dates?: boolean;
  or?: boolean;
  /** Columns before "Actions"; `all` is every saved document, for columns that look at another one. */
  columns: (all: Doc[]) => Column<Doc>[];
  filter?: (d: Doc) => boolean;
  /** Extra buttons in every row, after View and Print. */
  rowActions?: (d: Doc) => ReactNode;
  header?: ReactNode;
  /** No search card above the table (the Delivered List). */
  noFilters?: boolean;
  /** Leave out the eye button. */
  noView?: boolean;
  /** Replaces the add button, like "Back to pending for delivery list". */
  action?: ReactNode;
  /** A line of badges under the search boxes. */
  badges?: (rows: Doc[], all: Doc[]) => ReactNode;
}

/** A saved-documents list: the search card, the table, and View / Print on each row. */
export function DocListPage({ kind, title, description, brandTitle, breadcrumb, addLabel, addTo, placeholder, submitLabel, showAll, reset, dates = true, or, columns, filter, rowActions, header, noFilters, noView, action, badges }: Props) {
  const docs = useTradeStore((s) => s.docs);
  const [applied, setApplied] = useState<Applied>(NO_FILTER);
  const [viewing, setViewing] = useState<Doc | null>(null);
  const [tableKey, setTableKey] = useState(0);

  const rows = useMemo(() => {
    const q = applied.text.trim().toLowerCase();
    return docs.filter((d) => {
      if (d.kind !== kind || (filter && !filter(d))) return false;
      if (!inRange(d.date, applied)) return false;
      return !q || [d.invoiceNo, d.clientName, d.mobile, d.address].some((t) => t.toLowerCase().includes(q));
    });
  }, [docs, kind, filter, applied]);

  const actions: Column<Doc> = {
    header: 'Actions',
    cell: (d) => (
      <div className="table-actions">
        {!noView && <Button small icon={<Eye size={16} />} aria-label={`View ${d.invoiceNo}`} onClick={() => setViewing(d)} />}
        <Button small icon={<Printer size={16} />} aria-label={`Print ${d.invoiceNo}`} onClick={() => printDoc(d, toastError)} />
        {rowActions?.(d)}
      </div>
    ),
  };

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        brandTitle={brandTitle}
        breadcrumb={breadcrumb}
        actions={
          action ?? (
            <ButtonLink variant="primary" to={addTo} icon={<Plus size={16} />}>
              {addLabel}
            </ButtonLink>
          )
        }
      />
      <div className="stack">
        {!noFilters && (
          <ListFilters placeholder={placeholder} dates={dates} or={or} submitLabel={submitLabel} reset={reset} showAll={showAll} onApply={setApplied} onClear={() => setTableKey((k) => k + 1)}>
            {header}
            {badges?.(rows, docs)}
          </ListFilters>
        )}
        <DataTable key={tableKey} columns={[...columns(docs), actions]} rows={rows} rowKey={(d) => d.id} />
      </div>
      {viewing && <DocViewModal doc={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
