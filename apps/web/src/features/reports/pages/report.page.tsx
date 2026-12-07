import { ArrowLeft, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { messageOf } from '@/shared/api/http';
import { formatDate, formatNumber, isoDate } from '@/shared/lib/format';
import { esc, POPUP_BLOCKED, printDocument } from '@/shared/lib/print';
import { Button, ButtonLink } from '@/shared/ui/button';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { ListFilters } from '@/shared/ui/list-filters';
import { PageHeader } from '@/shared/ui/page-header';
import { toastError } from '@/shared/ui/toast';
import { cellText, REPORTS, type ReportDef } from '../report-defs';
import { ROW_LIMIT } from '../reports-data';

export function ReportPage() {
  const { id = '' } = useParams();
  const def = REPORTS[id];
  // A new key starts the screen again when one report is left for another.
  return def ? <Report key={id} def={def} /> : <Navigate to="/reports" replace />;
}

const thisMonth = () => ({ from: `${isoDate().slice(0, 7)}-01`, to: isoDate() });

function Report({ def }: { def: ReportDef }) {
  const [range, setRange] = useState(def.dated ? thisMonth() : { from: '', to: '' });
  const [text, setText] = useState('');
  const [tick, setTick] = useState(0);
  const [data, setData] = useState<{ rows: unknown[]; cut: boolean } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    setData(null);
    setError('');
    def
      .load(range)
      .then((result) => current && setData(result))
      .catch((err) => current && setError(messageOf(err)));
    return () => {
      current = false;
    };
  }, [def, range, tick]);

  const q = text.trim().toLowerCase();
  const rows = (data?.rows ?? []).filter((row) => !q || def.columns.some((c) => String(c.value(row as never)).toLowerCase().includes(q)));
  const totals = def.columns.map((c) => (c.sum ? cellText(c, rows.reduce<number>((a, row) => a + Number(c.value(row as never)), 0)) : ''));
  const period = def.dated ? `${range.from ? formatDate(range.from) : 'the start'} to ${range.to ? formatDate(range.to) : 'today'}` : `As on ${formatDate(isoDate())}`;

  const print = () => {
    const cell = (tag: 'th' | 'td', value: string, numeric?: boolean) => `<${tag}${numeric ? ' class="n"' : ''}>${esc(value)}</${tag}>`;
    const head = def.columns.map((c) => cell('th', c.header, c.numeric)).join('');
    const body = rows.map((row) => `<tr>${def.columns.map((c) => cell('td', cellText(c, c.value(row as never)), c.numeric)).join('')}</tr>`).join('');
    const foot = def.columns.map((c, i) => cell('th', i === 0 ? 'Total' : (totals[i] ?? ''), c.numeric)).join('');
    const html = `<style>table{border-collapse:collapse;width:100%;font-size:12px}td,th{border-bottom:1px solid #ddd;padding:3px 5px;text-align:left}.n{text-align:right}</style>
<h3>${esc(def.title)}</h3><p>${esc(period)}</p><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody><tfoot><tr>${foot}</tr></tfoot></table>`;
    if (!printDocument(def.title, html)) toastError(POPUP_BLOCKED);
  };

  const columns: Column<unknown>[] = def.columns.map((c) => ({ header: c.header, numeric: c.numeric, cell: (row) => cellText(c, c.value(row as never)) }));

  return (
    <>
      <PageHeader
        title={def.title}
        description={def.description}
        brandTitle
        breadcrumb={[{ label: 'Reports', to: '/reports' }, { label: def.title }]}
        actions={
          <>
            <ButtonLink variant="outline" to="/reports" icon={<ArrowLeft size={16} />}>
              All Reports
            </ButtonLink>
            <Button variant="dark" icon={<Printer size={16} />} disabled={rows.length === 0} onClick={print}>
              Print
            </Button>
          </>
        }
      />
      <div className="stack">
        <ListFilters
          placeholder="Find in the report"
          dates={def.dated}
          initial={{ text: '', ...range }}
          submitLabel="Search"
          onApply={(a) => {
            setText(a.text);
            if (!def.dated) return;
            if (a.from !== range.from || a.to !== range.to) setRange({ from: a.from, to: a.to });
            else setTick((n) => n + 1);
          }}
        />
        {error ? (
          <section className="card">
            <p className="table__empty" role="alert">
              {error}{' '}
              <button type="button" className="linkish" onClick={() => setTick((n) => n + 1)}>
                Try again
              </button>
            </p>
          </section>
        ) : !data ? (
          <section className="card">
            <p className="table__empty" role="status">
              Loading...
            </p>
          </section>
        ) : (
          <>
            {data.cut && (
              <p className="rp__cut" role="alert">
                Only the first {formatNumber(ROW_LIMIT)} rows were read, so the totals are not complete. Choose a shorter period.
              </p>
            )}
            <dl className="card rp__totals" aria-label="Totals">
              <div>
                <dt>Rows</dt>
                <dd>{formatNumber(rows.length)}</dd>
              </div>
              {def.columns.map(
                (c, i) =>
                  c.sum && (
                    <div key={c.header}>
                      <dt>{c.header}</dt>
                      <dd>{totals[i]}</dd>
                    </div>
                  ),
              )}
            </dl>
            <DataTable columns={columns} rows={rows} rowKey={(row) => String(data.rows.indexOf(row))} bare pageSizes={[25]} empty="Nothing to show for this period" />
          </>
        )}
      </div>
    </>
  );
}
