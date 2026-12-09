import { useMemo, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';

export interface Column<T> {
  header: string;
  cell: (row: T, index: number) => ReactNode;
  className?: string;
  /** Right-align numbers. */
  numeric?: boolean;
  /** Text the table search looks in. Without it the column is not searched. */
  text?: (row: T) => string;
}

/** Pass this when the server pages and searches: the table then only shows what it is given and says what the person asked for. */
export interface RemoteTable {
  page: number;
  pages: number;
  size: number;
  search: string;
  loading: boolean;
  error: string;
  onPage: (n: number) => void;
  onSize: (n: number) => void;
  onSearch: (text: string) => void;
  onRetry: () => void;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  pageSizes?: number[];
  empty?: string;
  /** Hide the "Show N entries" and "Search:" row. */
  bare?: boolean;
  remote?: RemoteTable;
  /** Draws each row as a tile instead: same search, pages and messages, no columns. */
  tile?: (row: T) => ReactNode;
}

/** The whole page window for the pager: ‹ 1 2 3 4 5 ... 10 › */
function pageWindow(current: number, pages: number): Array<number | '…'> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: Array<number | '…'> = [];
  const around = new Set([1, 2, current - 1, current, current + 1, pages]);
  for (let p = 1; p <= pages; p++) {
    if (around.has(p) || (current <= 4 && p <= 5)) out.push(p);
    else if (out[out.length - 1] !== '…') out.push('…');
  }
  return out;
}

export function DataTable<T>({ columns, rows, rowKey, pageSizes = [10, 25, 50, 100], empty = 'No data available in table', bare, remote, tile }: DataTableProps<T>) {
  const [localSize, setLocalSize] = useState(pageSizes[0]!);
  const [localQuery, setLocalQuery] = useState('');
  const [localPage, setLocalPage] = useState(1);
  const size = remote ? remote.size : localSize;
  const query = remote ? remote.search : localQuery;
  const setSize = remote ? remote.onSize : setLocalSize;
  const setQuery = remote ? remote.onSearch : setLocalQuery;
  const setPage = remote ? remote.onPage : setLocalPage;
  const page = remote ? remote.page : localPage;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (remote || !q) return rows;
    return rows.filter((r) => columns.some((c) => c.text?.(r).toLowerCase().includes(q)));
  }, [rows, query, columns]);

  const pages = remote ? remote.pages : Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);
  const visible = remote ? filtered : filtered.slice((current - 1) * size, current * size);

  const state = remote?.error ? (
    <>
      {remote.error}{' '}
      <button type="button" className="linkish" onClick={remote.onRetry}>
        Try again
      </button>
    </>
  ) : visible.length > 0 ? null : remote?.loading ? (
    'Loading...'
  ) : (
    empty
  );
  const stateRole = remote?.error ? 'alert' : remote?.loading ? 'status' : undefined;

  return (
    <section className="card table-card">
      {!bare && (
        <div className="table-tools">
          <label>
            Show
            <select
              className="select"
              aria-label="Entries per page"
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {pageSizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            entries
          </label>
          <label>
            Search:
            <input
              className="input"
              value={query}
              aria-label="Search the table"
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
      )}
      {tile ? (
        <>
          {state && (
            <p className="table__empty" role={stateRole}>
              {state}
            </p>
          )}
          <ul className="tiles">
            {visible.map((row) => (
              <li key={rowKey(row)}>{tile(row)}</li>
            ))}
          </ul>
        </>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.header} className={cx(c.numeric && 'num')}>
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state && (
                <tr>
                  <td className="table__empty" colSpan={columns.length} role={stateRole}>
                    {state}
                  </td>
                </tr>
              )}
              {visible.map((row, i) => (
                <tr key={rowKey(row)}>
                  {columns.map((c) => (
                    <td key={c.header} className={cx(c.numeric && 'num', c.className)}>
                      {c.cell(row, (current - 1) * size + i)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav className="pager" aria-label="Pages">
        <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}>
          ‹
        </button>
        {pageWindow(current, pages).map((p, i) =>
          p === '…' ? (
            <button key={`gap-${i}`} type="button" disabled>
              …
            </button>
          ) : (
            <button key={p} type="button" aria-current={p === current ? 'page' : undefined} aria-label={`Page ${p}`} onClick={() => setPage(p)}>
              {p}
            </button>
          ),
        )}
        <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}>
          ›
        </button>
      </nav>
    </section>
  );
}
