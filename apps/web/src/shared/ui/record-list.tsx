import { Plus, Printer, SquarePen, X } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDate } from '../lib/format';
import type { Collection, HasId } from '../lib/local-collection';
import { esc, POPUP_BLOCKED, printDocument } from '../lib/print';
import { ButtonLink, Button } from './button';
import { DataTable, type Column } from './data-table';
import { inRange, ListFilters, NO_FILTER, type Applied } from './list-filters';
import { PageHeader } from './page-header';
import { toast, toastError } from './toast';

/** A date the way the lists show it. */
export const dateCell = (iso: string) => <span className="code code--danger">{formatDate(iso.slice(0, 10))}</span>;
export const mutedCell = (text: ReactNode) => <span className="muted">{text}</span>;
export const statusPill = (text: string, tone: 'green' | 'neutral' | 'blue' | 'yellow' | 'red' = 'green') => <span className={`pill pill--${tone}`}>{text}</span>;

interface RecordListProps<T extends HasId> {
  title: string;
  description?: ReactNode;
  breadcrumb?: Array<{ label: string; to?: string }>;
  collection: Collection<T>;
  columns: Column<T>[];
  /** The button at the top right. */
  addLabel: string;
  addPath: string;
  /** The row's date, "YYYY-MM-DD": it turns on the From / To dates. */
  dateOf?: (r: T) => string;
  /** What the search box looks in. */
  textOf: (r: T) => string;
  placeholder?: string;
  /** "Filter by Date", "Search"... */
  submitLabel?: string;
  /** Show the edit button; it opens the entry screen with `?edit=<id>`. */
  edit?: boolean;
  /** More buttons on each row, before edit. */
  rowActions?: (r: T) => ReactNode;
  /** Show a delete button. */
  remove?: boolean;
  /** A printed copy of one row. */
  printRow?: (r: T) => string;
  /** Keep only some rows (a status chip). */
  where?: (r: T) => boolean;
  /** Content between the filters and the table: chips, stat cards. */
  above?: ReactNode;
  showAll?: boolean;
  /** Dates the boxes start with. */
  initial?: Applied;
  empty?: string;
}

/** A list screen: the search card, the table, and edit / print / delete on each row. The records come from a local collection. */
export function RecordList<T extends HasId>(props: RecordListProps<T>) {
  const { title, description, breadcrumb, collection, columns, addLabel, addPath, dateOf, textOf, placeholder = 'Search...', submitLabel = 'Search', edit = true, remove, printRow, rowActions, where, above, showAll, initial = NO_FILTER, empty } = props;
  const rows = collection.useRows((s) => s.rows);
  const navigate = useNavigate();
  const [applied, setApplied] = useState<Applied>(initial);

  const shown = useMemo(() => {
    const q = applied.text.trim().toLowerCase();
    return rows.filter((r) => (!where || where(r)) && (!q || textOf(r).toLowerCase().includes(q)) && (!dateOf || inRange(dateOf(r).slice(0, 10), applied)));
  }, [rows, applied, where, textOf, dateOf]);

  const all: Column<T>[] = [
    { header: '#', cell: (_r, n) => <span className="muted">{n + 1}</span> },
    ...columns,
    ...(edit || remove || printRow || rowActions
      ? [
          {
            header: 'Actions',
            cell: (r: T) => (
              <div className="table-actions">
                {rowActions?.(r)}
                {edit && <Button small icon={<SquarePen size={16} />} aria-label="Edit" onClick={() => navigate(`${addPath}?edit=${r.id}`)} />}
                {printRow && (
                  <Button
                    small
                    icon={<Printer size={16} />}
                    aria-label="Print"
                    onClick={() => {
                      if (!printDocument(title, printRow(r))) toastError(POPUP_BLOCKED);
                    }}
                  />
                )}
                {remove && (
                  <Button
                    small
                    icon={<X size={16} />}
                    aria-label="Delete"
                    onClick={() => {
                      if (window.confirm('Delete this record?')) {
                        collection.useRows.getState().remove(r.id);
                        toast('Deleted.');
                      }
                    }}
                  />
                )}
              </div>
            ),
          } satisfies Column<T>,
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        brandTitle
        breadcrumb={breadcrumb}
        actions={
          <ButtonLink variant="primary" to={addPath} icon={<Plus size={16} />}>
            {addLabel}
          </ButtonLink>
        }
      />
      <div className="stack">
        <ListFilters placeholder={placeholder} dates={!!dateOf} submitLabel={submitLabel} showAll={showAll} reset={!dateOf && !showAll} onApply={setApplied} initial={initial} />
        {above}
        <DataTable columns={all} rows={shown} rowKey={(r) => r.id} empty={empty} />
      </div>
    </>
  );
}

/** A plain printed copy: a title and label / value lines. */
export const printLines = (title: string, lines: Array<[string, ReactNode | string | number]>) =>
  `<h3>${esc(title)}</h3>` + lines.map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(String(v))}</p>`).join('');

