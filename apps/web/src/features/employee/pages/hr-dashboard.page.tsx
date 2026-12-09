import { CalendarDays, ClipboardCheck, ClipboardList, Cog, MapPin, Palmtree, Receipt, Search, UserPlus, Users, UserCheck, UserX, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatFixed, isoDate } from '@/shared/lib/format';
import { monthStart } from '@/shared/lib/local-collection';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Field, TextInput } from '@/shared/ui/field';
import { StatCard, StatRow } from '@/shared/ui/stat-card';
import { notInDesign, toast } from '@/shared/ui/toast';
import { attendances, salaryPayments } from '../employee-data';
import { useEmployees } from '../employees-store';

const ACTIONS: Array<[string, string, typeof UserPlus]> = [
  ['Add Employee', '/employee', UserPlus],
  ['View Employee List', '/employee/list', ClipboardList],
  ['Take Attendance', '/employee/attendance', ClipboardCheck],
  ['Pay Salary', '/employee/payment-salary', Wallet],
  ['Salary Settings', '/employee/salary-configuration', Cog],
];
const REPORTS = ['Attendance Report', 'Employee Report', 'Salary Settings Report', 'Salary Payment Report'];
const MARK = { P: 'Present', A: 'Absent', L: 'Leave' } as const;

export function HrDashboardPage() {
  const people = useEmployees();
  const marks = attendances.useRows((s) => s.rows);
  const paid = salaryPayments.useRows((s) => s.rows);
  const today = isoDate();
  const [who, setWho] = useState('');
  const [from, setFrom] = useState(monthStart(today));
  const [to, setTo] = useState(today);
  const [shown, setShown] = useState<{ id: string; from: string; to: string } | null>(null);
  const [place, setPlace] = useState('');

  const todays = marks.find((m) => m.date === today)?.marks ?? {};
  const count = (m: 'P' | 'A' | 'L') => Object.values(todays).filter((v) => v === m).length;
  const salaryThisMonth = paid.filter((p) => p.date >= monthStart(today)).reduce((a, p) => a + (Number(p.amount) || 0), 0);

  const matches = useMemo(() => {
    const q = who.trim().toLowerCase();
    return q ? people.filter((p) => `${p.name} ${p.ref} ${p.mobile}`.toLowerCase().includes(q)).slice(0, 6) : [];
  }, [who, people]);
  const person = people.find((p) => p.id === shown?.id);
  const days = shown ? marks.filter((m) => m.date >= shown.from && m.date <= shown.to && m.marks[shown.id]).sort((a, b) => a.date.localeCompare(b.date)) : [];

  const load = () => {
    const p = people.find((x) => `${x.name} (${x.ref})` === who) ?? matches[0];
    if (!p) return toast('Choose an employee from the list first.');
    setWho(`${p.name} (${p.ref})`);
    setShown({ id: p.id, from, to });
  };
  const locate = () => {
    if (!navigator.geolocation) return setPlace('This browser cannot give its location.');
    setPlace('Getting location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => setPlace(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (±${Math.round(pos.coords.accuracy)} m)`),
      () => setPlace('Location was not allowed.'),
    );
  };

  return (
    <>
      <section className="hub">
        <h1 className="hub__title">
          <Users size={20} aria-hidden="true" /> HR Dashboard
        </h1>
        <p className="hub__sub">Manage employees, attendance, and payroll in one place</p>
      </section>

      <h2 className="record__section">Overview</h2>
      <StatRow>
        <StatCard label="Total Employees" value={people.length} icon={Users} tone="blue" />
        <StatCard label="Present Today" value={count('P')} icon={UserCheck} tone="green" />
        <StatCard label="Absent Today" value={count('A')} icon={UserX} tone="red" />
        <StatCard label="On Leave" value={count('L')} icon={Palmtree} tone="orange" />
        <StatCard label="Salary Paid This Month" value={formatFixed(salaryThisMonth)} icon={Receipt} tone="violet" />
      </StatRow>

      <h2 className="record__section">Employee Attendance Insight</h2>
      <p className="muted">Look up one employee, set a date range, and review portal/manual attendance with times, GPS, and place names.</p>
      <Card title="Lookup" bodyClassName="stack">
        <p className="muted">Type to search, then choose from the list</p>
        <div className="grid grid--4" style={{ alignItems: 'end' }}>
          <Field label="Employee">
            {(id) => (
              <>
                <TextInput id={id} placeholder="Name, ID, or mobile..." list="hr-employees" value={who} onChange={(e) => { setWho(e.target.value); setShown(null); }} />
                <datalist id="hr-employees">
                  {matches.map((p) => (
                    <option key={p.id} value={`${p.name} (${p.ref})`} />
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Field label="From">{(id) => <TextInput id={id} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
          <Field label="To">{(id) => <TextInput id={id} type="date" value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
          <Button variant="primary" icon={<Search size={16} />} onClick={load}>
            Load report
          </Button>
        </div>
        {shown && person && (
          <table className="table">
            <caption className="muted">
              {person.name} — {formatDate(shown.from)} to {formatDate(shown.to)}: {days.filter((d) => d.marks[shown.id] === 'P').length} present, {days.filter((d) => d.marks[shown.id] === 'A').length} absent, {days.filter((d) => d.marks[shown.id] === 'L').length} on leave
            </caption>
            <thead>
              <tr>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {days.length === 0 && (
                <tr>
                  <td colSpan={2} className="table__empty">
                    No attendance saved for these dates.
                  </td>
                </tr>
              )}
              {days.map((d) => (
                <tr key={d.id}>
                  <td>{formatDate(d.date)}</td>
                  <td>{MARK[d.marks[shown.id]!]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="card" style={{ padding: 12, borderStyle: 'dashed' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <p className="stat__label">This device (optional)</p>
              <p className="muted">Shows your current browser location — useful to compare with employee check-in places.</p>
            </div>
            <Button small variant="brand-outline" icon={<MapPin size={14} />} onClick={locate}>
              Get location
            </Button>
          </div>
          <p>{place || 'Tap "Get location" to see coordinates.'}</p>
        </div>
      </Card>

      <h2 className="record__section">Quick Actions</h2>
      <div className="stat-row">
        {ACTIONS.map(([text, to, Icon]) => (
          <Link key={to} to={to} className="card stat">
            <Icon size={18} aria-hidden="true" /> {text}
          </Link>
        ))}
      </div>

      <h2 className="record__section">Reports &amp; Settings</h2>
      <div className="stat-row">
        {REPORTS.map((text) => (
          <button key={text} type="button" className="card stat" onClick={() => notInDesign(text)}>
            <CalendarDays size={18} aria-hidden="true" /> {text}
          </button>
        ))}
      </div>
    </>
  );
}
