import { Banknote, Pencil, Target as TargetIcon, TrendingUp, PieChart } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatFixed, isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Field, Select, TextInput } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { PageHeader } from '@/shared/ui/page-header';
import { Sections, type Draft } from '@/shared/ui/record-form';
import { statusPill } from '@/shared/ui/record-list';
import { StatCard, StatRow } from '@/shared/ui/stat-card';
import { toast, toastError } from '@/shared/ui/toast';
import { targets, type Target } from '../others-data';

const n = (v: unknown) => Number(v) || 0;
const TYPES = ['Employee', 'Item', 'Company', 'Category', 'Branch'];
const PERIODS = ['Daily', 'Weekly', 'Monthly', 'Yearly'];

type Status = 'Achieved' | 'In Progress' | 'Missed';
const statusOf = (t: Target, today = isoDate()): Status => (n(t.achieved) >= n(t.target) && n(t.target) > 0 ? 'Achieved' : t.end < today ? 'Missed' : 'In Progress');
const tone = { Achieved: 'green', 'In Progress': 'yellow', Missed: 'red' } as const;

export function TargetSettingsPage() {
  const rows = targets.useRows((s) => s.rows);
  const [view, setView] = useState<'Table' | 'Grid'>('Table');
  const [text, setText] = useState('');
  const [type, setType] = useState('');
  const [period, setPeriod] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<Target | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>({});

  const counts = { Achieved: 0, 'In Progress': 0, Missed: 0 };
  rows.forEach((t) => counts[statusOf(t)]++);
  const targetValue = rows.reduce((a, t) => a + n(t.target), 0);
  const achieved = rows.reduce((a, t) => a + n(t.achieved), 0);
  const shown = rows.filter((t) => (!type || t.type === type) && (!period || t.period === period) && (!status || statusOf(t) === status) && `${t.reference} ${t.refCode}`.toLowerCase().includes(text.toLowerCase()));

  const open = (t: Target | 'new') => {
    setEditing(t);
    setDraft(t === 'new' ? { type: 'Employee', reference: '', refCode: '', period: 'Monthly', start: isoDate(), end: isoDate(), target: '', achieved: 0 } : { ...(t as unknown as Draft) });
  };
  const save = () => {
    if (draft.reference === '') return toastError('Reference is required.');
    if (!(n(draft.target) > 0)) return toastError('Target must be more than zero.');
    if (String(draft.end) < String(draft.start)) return toastError('End date must be after the start date.');
    if (editing === 'new') targets.useRows.getState().add(draft as Omit<Target, 'id'>);
    else if (editing) targets.useRows.getState().update(editing.id, draft as Partial<Target>);
    toast('Target saved.');
    setEditing(null);
  };

  return (
    <>
      <PageHeader title="Target Settings" description="Define and monitor item / company / employee sales targets for this branch." guide actions={<Button variant="primary" onClick={() => open('new')}>New Target</Button>} />
      <StatRow>
        <StatCard label="Total Targets" value={rows.length} note={`${counts.Achieved} achieved · ${counts['In Progress']} active · ${counts.Missed} missed`} icon={TargetIcon} tone="blue" />
        <StatCard label="Target Value" value={formatFixed(targetValue)} note="Combined goal amount" icon={Banknote} tone="orange" />
        <StatCard label="Achieved Value" value={formatFixed(achieved)} note="Realised sales so far" icon={TrendingUp} tone="green" />
        <StatCard label="Overall Progress" value={`${targetValue ? Math.round((achieved / targetValue) * 100) : 0}%`} icon={PieChart} tone="violet" />
      </StatRow>
      <section className="card">
        <div className="card__body stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="row" role="group" aria-label="View">
              {(['Table', 'Grid'] as const).map((v) => (
                <Button key={v} small variant={view === v ? 'primary' : 'outline'} aria-pressed={view === v} onClick={() => setView(v)}>
                  {v}
                </Button>
              ))}
            </span>
            <TextInput aria-label="Search targets" placeholder="Search reference name or code..." value={text} onChange={(e) => setText(e.target.value)} style={{ maxWidth: 320 }} />
          </div>
          <div className="grid grid--4">
            <Field label="Target Type">{(id) => <Select id={id} value={type} options={[{ value: '', label: 'All Types' }, ...TYPES.map((x) => ({ value: x, label: x }))]} onChange={(e) => setType(e.target.value)} />}</Field>
            <Field label="Period">{(id) => <Select id={id} value={period} options={[{ value: '', label: 'All Periods' }, ...PERIODS.map((x) => ({ value: x, label: x }))]} onChange={(e) => setPeriod(e.target.value)} />}</Field>
            <Field label="Status">{(id) => <Select id={id} value={status} options={[{ value: '', label: 'All Statuses' }, ...(['Achieved', 'In Progress', 'Missed'] as const).map((x) => ({ value: x, label: x }))]} onChange={(e) => setStatus(e.target.value)} />}</Field>
            <Button variant="outline" onClick={() => { setText(''); setType(''); setPeriod(''); setStatus(''); }}>
              Reset
            </Button>
          </div>
          <p className="muted">
            {rows.length} total · {counts.Achieved} achieved · {counts['In Progress']} in progress · {counts.Missed} missed
          </p>
        </div>
      </section>
      {view === 'Table' ? (
        <section className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Type</th>
                  <th>Reference</th>
                  <th>Period</th>
                  <th>Date Range</th>
                  <th className="num">Target</th>
                  <th className="num">Achieved</th>
                  <th>Progress</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={10} className="table__empty">
                      No target yet.
                    </td>
                  </tr>
                )}
                {shown.map((t, i) => (
                  <tr key={t.id}>
                    <td>{i + 1}</td>
                    <td>{statusPill(t.type, 'blue')}</td>
                    <td>
                      {t.reference}
                      <br />
                      <span className="muted">{t.refCode}</span>
                    </td>
                    <td>{t.period}</td>
                    <td>
                      {formatDate(t.start)}
                      <br />
                      <span className="muted">to {formatDate(t.end)}</span>
                    </td>
                    <td className="num">{formatFixed(n(t.target))}</td>
                    <td className="num">{formatFixed(n(t.achieved))}</td>
                    <td>
                      <progress max={100} value={Math.min(100, Math.round((n(t.achieved) / n(t.target)) * 100) || 0)} aria-label={`Progress of ${t.reference}`} /> {Math.round((n(t.achieved) / n(t.target)) * 100) || 0}%
                    </td>
                    <td>{statusPill(statusOf(t), tone[statusOf(t)])}</td>
                    <td>
                      <Button small icon={<Pencil size={14} />} aria-label={`Edit ${t.reference}`} onClick={() => open(t)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <ul className="stat-row" style={{ listStyle: 'none', padding: 0 }}>
          {shown.map((t) => (
            <li key={t.id} className="card" style={{ padding: 14 }}>
              <p>{statusPill(t.type, 'blue')} {statusPill(statusOf(t), tone[statusOf(t)])}</p>
              <p><b>{t.reference}</b></p>
              <p className="muted">{t.period} · {formatDate(t.start)} to {formatDate(t.end)}</p>
              <p>{formatFixed(n(t.achieved))} / {formatFixed(n(t.target))}</p>
              <Button small icon={<Pencil size={14} />} onClick={() => open(t)}>Edit</Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Modal
          title={editing === 'new' ? 'New Target' : 'Edit Target'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="primary" onClick={save}>
                Save Target
              </Button>
            </>
          }
        >
          <Sections
            draft={draft}
            set={(k, v) => setDraft((d) => ({ ...d, [k]: v }))}
            sections={[
              {
                cols: 2,
                fields: [
                  { key: 'type', label: 'Target Type', kind: 'select', options: TYPES },
                  { key: 'reference', label: 'Reference', required: true, placeholder: 'Employee, item or company name' },
                  { key: 'refCode', label: 'Code' },
                  { key: 'period', label: 'Period', kind: 'select', options: PERIODS },
                  { key: 'start', label: 'Start', kind: 'date' },
                  { key: 'end', label: 'End', kind: 'date' },
                  { key: 'target', label: 'Target', kind: 'number', required: true },
                  { key: 'achieved', label: 'Achieved', kind: 'number' },
                ],
              },
            ]}
          />
        </Modal>
      )}
    </>
  );
}
