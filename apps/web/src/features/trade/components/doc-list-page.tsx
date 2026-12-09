import { Eye, Plus, Printer } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { usePaged } from '@/shared/lib/use-paged';
import { formatDate, formatFixed, isoDate } from '@/shared/lib/format';
import { Button, ButtonLink } from '@/shared/ui/button';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { ListFilters } from '@/shared/ui/list-filters';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { printDoc } from '../doc-html';
import { tradeApi, type DocQuery } from '../trade-api';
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
  /** Columns before "Actions". */
  columns: Column<Doc>[];
  /** Only the documents with this status, or delivered or not. */
  only?: Pick<DocQuery, 'status' | 'delivered'>;
  /** Extra buttons in every row, after View and Print. `reload` asks for the list again. */
  rowActions?: (d: Doc, reload: () => void) => ReactNode;
  header?: ReactNode;
  /** No search card above the table (the Delivered List). */
  noFilters?: boolean;
  /** Leave out the eye button. */
  noView?: boolean;
  /** Replaces the add button, like "Back to pending for delivery list". */
  action?: ReactNode;
  /** A line of badges under the search boxes: how many are shown, and how many there are without a search. */
  badges?: (shown: number, all: number) => ReactNode;
}

/** A saved-documents list: the search card, the table, and View / Print on each row. */
export function DocListPage({ kind, title, description, brandTitle, breadcrumb, addLabel, addTo, placeholder, submitLabel, showAll, reset, dates = true, or, columns, only, rowActions, header, noFilters, noView, action, badges }: Props) {
  // A list opens on today's documents. A list of work still waiting (Show All) opens on everything.
  const [today] = useState(() => (dates && !noFilters && !showAll ? isoDate() : ''));
  const [range, setDates] = useState({ from: today, to: today });
  const [viewing, setViewing] = useState<Doc | null>(null);
  const [all, setAll] = useState(0);
  const list = usePaged(
    async ({ page, limit, search }) => {
      const result = await tradeApi.list(kind, { page, limit, search, ...range, ...only });
      if (!search && !range.from && !range.to) setAll(result.total);
      return result;
    },
    [kind, range, only],
  );

  const actions: Column<Doc> = {
    header: 'Actions',
    cell: (d) => (
      <div className="table-actions">
        {!noView && <Button small icon={<Eye size={16} />} aria-label={`View ${d.invoiceNo}`} onClick={() => setViewing(d)} />}
        <Button small icon={<Printer size={16} />} aria-label={`Print ${d.invoiceNo}`} onClick={() => printDoc(d, toastError)} />
        {rowActions?.(d, list.reload)}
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
          <ListFilters initial={{ text: '', from: today, to: today }} placeholder={placeholder} dates={dates} or={or} submitLabel={submitLabel} reset={reset} showAll={showAll} onApply={(a) => { setDates(or && a.text ? { from: '', to: '' } : { from: a.from, to: a.to }); list.setSearch(a.text, true); }}>
            {header}
            {badges?.(list.rows.length, all)}
          </ListFilters>
        )}
        <DataTable
          columns={[...columns, actions]}
          rows={list.rows}
          rowKey={(d) => d.id}
          remote={{ page: list.page, pages: list.pages, size: list.size, search: list.search, loading: list.loading, error: list.error, onPage: list.setPage, onSize: list.setSize, onSearch: list.setSearch, onRetry: list.reload }}
        />
      </div>
      {viewing && <DocViewModal doc={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
