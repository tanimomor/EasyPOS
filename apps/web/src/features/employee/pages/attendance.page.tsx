import { CalendarCheck, Check, ClipboardCheck, Plus, Save, Users, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { attendances } from '../employee-data';
import { useEmployees } from '../employees-store';

type Mark = 'P' | 'A' | 'L';
const LABEL: Record<Mark, string> = { P: 'Present', A: 'Absent', L: 'Leave' };

export function AttendancePage() {
  const people = useEmployees();
  const saved = attendances.useRows((s) => s.rows);
  const [date, setDate] = useState(isoDate());
  const [loaded, setLoaded] = useState(false);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [query, setQuery] = useState('');

  const active = useMemo(() => people.filter((p) => p.active), [people]);
  const shown = active.filter((p) => `${p.ref} ${p.name} ${p.mobile}`.toLowerCase().includes(query.toLowerCase()));
  const count = (m: Mark) => active.filter((p) => marks[p.id] === m).length;

  const load = () => {
    const earlier = saved.find((s) => s.date === date);
    setMarks(earlier ? { ...earlier.marks } : {});
    setLoaded(true);
  };
  const all = (m: Mark) => setMarks(Object.fromEntries(active.map((p) => [p.id, m])));
  const clear = () => {
    setLoaded(false);
    setMarks({});
    setQuery('');
  };
  const save = () => {
    if (!loaded) return toastError('Select a date and click Load Employees first.');
    const earlier = saved.find((s) => s.date === date);
    if (earlier) attendances.useRows.getState().update(earlier.id, { marks });
    else attendances.useRows.getState().add({ date, marks });
    toast(`Attendance of ${date} saved.`);
  };

  return (
    <>
      <PageHeader title="Employee Attendance" description="Mark daily attendance by date. Select Present (P), Absent (A) or Leave (L) for each employee." brandTitle guide />
      <section className="hub" style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="row">
          <ClipboardCheck size={20} aria-hidden="true" /> <span className="hub__title">Employee Attendance</span>
        </span>
        <Button variant="outline" small icon={<CalendarCheck size={14} />} onClick={() => notInDesign('Attendance Reports')}>
          Attendance Reports
        </Button>
      </section>
      <section className="card">
        <div className="card__head">
          <strong>Select Date &amp; Load</strong>
        </div>
        <div className="card__body row" style={{ alignItems: 'end', flexWrap: 'wrap' }}>
          <Field label="Date (DD/MM/YYYY)">{(id) => <TextInput id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Button variant="primary" icon={<Users size={16} />} onClick={load}>
            Load Employees
          </Button>
          <span style={{ marginLeft: 'auto' }} className="row">
            <Button small variant="success" icon={<Check size={14} />} onClick={() => all('P')} disabled={!loaded}>
              All Present
            </Button>
            <Button small variant="primary" icon={<X size={14} />} onClick={() => all('A')} disabled={!loaded}>
              All Absent
            </Button>
            <Button small variant="violet" onClick={() => all('L')} disabled={!loaded}>
              All Leave
            </Button>
          </span>
        </div>
      </section>
      <section className="card table-card">
        <div className="card__head">
          <strong>Attendance List</strong>
        </div>
        <div className="card__body">
          <TextInput aria-label="Search employees" placeholder="Search by ID, name, or mobile..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Employee ID</th>
                <th>Name</th>
                <th>Mobile</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Duration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {!loaded && (
                <tr>
                  <td colSpan={8} className="table__empty">
                    Select date and click Load Employees.
                  </td>
                </tr>
              )}
              {loaded && shown.length === 0 && (
                <tr>
                  <td colSpan={8} className="table__empty">
                    No active employee yet.
                  </td>
                </tr>
              )}
              {loaded &&
                shown.map((p, i) => (
                  <tr key={p.id}>
                    <td>{i + 1}</td>
                    <td>{p.ref}</td>
                    <td>{p.name}</td>
                    <td>{p.mobile}</td>
                    <td className="muted">-</td>
                    <td className="muted">-</td>
                    <td className="muted">-</td>
                    <td>
                      <span className="row" role="group" aria-label={`Status of ${p.name}`}>
                        {(['P', 'A', 'L'] as Mark[]).map((m) => (
                          <Button key={m} small variant={marks[p.id] === m ? 'primary' : 'outline'} aria-pressed={marks[p.id] === m} aria-label={`${LABEL[m]} ${p.name}`} onClick={() => setMarks((x) => ({ ...x, [p.id]: m }))}>
                            {m}
                          </Button>
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="card__body row" style={{ justifyContent: 'space-between' }}>
          <span className="muted">
            Total: {loaded ? active.length : 0} | Present: {count('P')} | Absent: {count('A')} | Leave: {count('L')} | Unmarked: {loaded ? active.length - count('P') - count('A') - count('L') : 0}
          </span>
          <span className="row">
            <Button variant="primary" icon={<Save size={16} />} onClick={save} disabled={!loaded}>
              Save Attendance
            </Button>
            <Button variant="success" icon={<Plus size={16} />} onClick={clear}>
              New / Clear
            </Button>
          </span>
        </div>
      </section>
    </>
  );
}
