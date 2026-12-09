import { ArrowLeft, CalendarDays, FileText, Printer } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { isoDate } from '../lib/format';
import { monthStart } from '../lib/local-collection';
import { esc, POPUP_BLOCKED, printDocument } from '../lib/print';
import { Button } from './button';
import { Field, Select, Switch, TextInput } from './field';
import { PageHeader } from './page-header';
import { toastError } from './toast';

export interface ReportResult {
  columns: string[];
  rows: Array<Array<string | number>>;
}

export interface ReportDef {
  id: string;
  label: string;
  /** Works the report out of the records for the dates (empty means no limit). */
  run: (range: { from: string; to: string; extra: string }) => ReportResult;
}

interface ReportPickerProps {
  title: string;
  description: string;
  reports: ReportDef[];
  backPath: string;
  /** The first of the month to today, or today to today. */
  defaultFrom?: 'month' | 'today';
  /** "Preview" or "Show Report". */
  showLabel?: string;
  /** A switch "Enable Date Filter" and the Today / This Month / All chips, as Mobile Banking has. */
  dateFilter?: boolean;
  /** More filters under the dates (a service drop-down); the picker reruns the report when they change through `extraKey`. */
  extra?: ReactNode;
  /** A drop-down under the dates; what is picked goes to the report as `extra`. */
  filter?: { label: string; placeholder: string; options: string[] };
}

/** The report screens of Others: pick a report on the left, the dates on the right, and the result appears below. */
export function ReportPicker({ title, description, reports, backPath, defaultFrom = 'month', showLabel = 'Show Report', dateFilter, extra, filter }: ReportPickerProps) {
  const navigate = useNavigate();
  const today = isoDate();
  const [picked, setPicked] = useState(reports[0]!.id);
  const [from, setFrom] = useState(defaultFrom === 'month' ? monthStart(today) : today);
  const [to, setTo] = useState(today);
  const [useDates, setUseDates] = useState(true);
  const [extraValue, setExtraValue] = useState('');
  const [result, setResult] = useState<ReportResult | null>(null);
  const report = reports.find((r) => r.id === picked)!;

  const show = () => setResult(report.run({ from: useDates ? from : '', to: useDates ? to : '', extra: extraValue }));
  const print = () => {
    if (!result) return;
    const body = `<h3>${esc(report.label)}</h3><table border="1" cellspacing="0" cellpadding="4"><tr>${result.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${result.rows
      .map((r) => `<tr>${r.map((c) => `<td>${esc(String(c))}</td>`).join('')}</tr>`)
      .join('')}</table>`;
    if (!printDocument(report.label, body)) toastError(POPUP_BLOCKED);
  };

  return (
    <>
      <PageHeader title={title} description={description} brandTitle guide={dateFilter} />
      <div className="report-pick">
        <section className="card">
          <header className="report-pick__head">
            <FileText size={14} aria-hidden="true" /> Report Type
          </header>
          <div className="card__body stack" role="radiogroup" aria-label="Report Type">
            {reports.map((r) => (
              <label key={r.id} className="check">
                <input type="radio" name="report" checked={picked === r.id} onChange={() => setPicked(r.id)} />
                {r.label}
              </label>
            ))}
          </div>
        </section>
        <section className="card">
          <header className="report-pick__head">
            <CalendarDays size={14} aria-hidden="true" /> {dateFilter ? 'Date & Actions' : 'Filters & Actions'}
          </header>
          <div className="card__body stack">
            {dateFilter && (
              <div className="row">
                <Switch label="Enable Date Filter" checked={useDates} onChange={setUseDates} />
                <span>Enable Date Filter</span>
                <Button small variant="brand-outline" onClick={() => { setFrom(today); setTo(today); }}>Today</Button>
                <Button small variant="brand-outline" onClick={() => { setFrom(monthStart(today)); setTo(today); }}>This Month</Button>
                <Button small variant="brand-outline" onClick={() => setUseDates(false)}>All</Button>
              </div>
            )}
            <div className="grid grid--2">
              <Field label="From Date">{(id) => <TextInput id={id} type="date" disabled={!useDates} value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
              <Field label="To Date">{(id) => <TextInput id={id} type="date" disabled={!useDates} value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
            </div>
            {filter && <Field label={filter.label}>{(id) => <Select id={id} placeholder={filter.placeholder} value={extraValue} options={filter.options.map((o) => ({ value: o, label: o }))} onChange={(e) => setExtraValue(e.target.value)} />}</Field>}
            {extra}
            <div className="grid grid--2">
              <Button variant="brand-outline" icon={<Printer size={16} />} onClick={show}>
                {showLabel}
              </Button>
              <Button variant="outline" icon={<ArrowLeft size={16} />} onClick={() => navigate(backPath)}>
                Go Back
              </Button>
            </div>
          </div>
        </section>
      </div>
      {result && (
        <section className="card table-card">
          <header className="card__head">
            <strong>{report.label}</strong>
            <Button small icon={<Printer size={14} />} onClick={print}>
              Print
            </Button>
          </header>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {result.columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.length === 0 && (
                  <tr>
                    <td colSpan={result.columns.length} className="table__empty">
                      No data for these dates.
                    </td>
                  </tr>
                )}
                {result.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, k) => (
                      <td key={k}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
