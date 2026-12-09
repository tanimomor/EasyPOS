import { Car, IdCard, Hand, Wrench, Ban, ChartBar } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatFixed, isoDate } from '@/shared/lib/format';
import { monthStart } from '@/shared/lib/local-collection';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Field, Select, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { RecordForm, Sections, type Draft } from '@/shared/ui/record-form';
import { RecordList, mutedCell, statusPill } from '@/shared/ui/record-list';
import { ReportPicker, type ReportDef } from '@/shared/ui/report-picker';
import { StatCard, StatRow } from '@/shared/ui/stat-card';
import { toast } from '@/shared/ui/toast';
import { addDays } from '../dates';
import { collections, downtimes, drivers, serviceExpenses, vehicles, type Collect, type Downtime, type Driver, type ServiceExpense, type Vehicle } from '../others-data';

const n = (v: unknown) => Number(v) || 0;
const inRange = (d: string, r: { from: string; to: string }) => (!r.from || d.slice(0, 10) >= r.from) && (!r.to || d.slice(0, 10) <= r.to);

export function VehicleDashboardPage() {
  const cars = vehicles.useRows((s) => s.rows);
  const people = drivers.useRows((s) => s.rows);
  const cols = collections.useRows((s) => s.rows);
  const exps = serviceExpenses.useRows((s) => s.rows);
  const downs = downtimes.useRows((s) => s.rows);
  const today = isoDate();
  const month = monthStart(today);
  const day = cols.filter((c) => c.date === today);
  const mCols = cols.filter((c) => c.date >= month && c.deposited);
  const income = mCols.reduce((a, c) => a + n(c.deposit), 0);
  const expense = cols.filter((c) => c.date >= month).reduce((a, c) => a + n(c.expense), 0) + exps.filter((e) => e.date >= month).reduce((a, e) => a + n(e.amount), 0);
  const down = downs.filter((d) => !d.restarted);
  const expiring = people.filter((p) => p.licenseExpiry && p.licenseExpiry <= addDays(today, 30));
  const tiles: Array<[string, string, typeof Car]> = [
    ['Daily Collection', '/others/vehicle-management/collection', Hand],
    ['Service / Expense', '/others/vehicle-management/expense', Wrench],
    ['Add Downtime', '/others/vehicle-management/downtime', Ban],
    ['Vehicles', '/others/vehicle-management/add-vehicle', Car],
    ['Drivers', '/others/vehicle-management/add-driver', IdCard],
    ['Reports', '/others/vehicle-management/reports', ChartBar],
  ];
  const top = cars.map((v) => {
    const i = cols.filter((c) => c.vehicleId === v.id && c.date >= month && c.deposited).reduce((a, c) => a + n(c.deposit), 0);
    const e = exps.filter((x) => x.vehicleId === v.id && x.date >= month).reduce((a, x) => a + n(x.amount), 0);
    return { v, i, e };
  });
  return (
    <>
      <section className="hub hub--green">
        <h1 className="hub__title">Vehicle Management Dashboard</h1>
        <p className="hub__sub">This month {month} – {today}</p>
        <div className="hub__actions">
          {tiles.map(([text, to, Icon]) => (
            <Link key={to} to={to}><Icon size={18} aria-hidden="true" /> {text}</Link>
          ))}
        </div>
      </section>
      <StatRow>
        <StatCard label="Today's Collection" value={formatFixed(day.reduce((a, c) => a + n(c.deposit), 0))} note={`${day.length} vehicle(s) reported today`} icon={Hand} tone="green" />
        <StatCard label="This Month Income" value={formatFixed(income)} note="approved deposits" icon={Car} tone="blue" />
        <StatCard label="This Month Expense" value={formatFixed(expense)} note="daily + service" icon={Wrench} tone="orange" />
        <StatCard label="This Month Net" value={formatFixed(income - expense)} note={`${down.length} on downtime now`} icon={ChartBar} tone="green" />
      </StatRow>
      <p className="chip-row">
        <span className="pill pill--blue">{cars.filter((v) => v.status === 'Active').length} / {cars.length} vehicles active</span>
        <span className="pill pill--green">{people.filter((d) => d.status === 'Active').length} / {people.length} drivers active</span>
        <span className="pill pill--red">{down.length} on downtime now</span>
        <span className="pill pill--yellow">{cars.filter((v) => v.status === 'Active' && !v.driverId).length} active vehicle(s) without driver</span>
        <span className="pill pill--yellow">{cols.filter((c) => !c.deposited).length} collection(s) pending approval</span>
      </p>
      <div className="grid grid--2">
        <div className="stack">
          <Card title={<>Vehicles on Downtime Now <span className="badge badge--neutral">{down.length}</span></>}>
            {down.length === 0 ? <p className="muted">No vehicle is on downtime.</p> : <ul>{down.map((d) => <li key={d.id}>{d.vehicle} — {d.reason} (since {formatDate(d.from)})</li>)}</ul>}
          </Card>
          <Card title={<>Driving Licence Expiring (30 days) <span className="badge badge--neutral">{expiring.length}</span></>}>
            {expiring.length === 0 ? <p className="muted">No licence expiring soon.</p> : <ul>{expiring.map((d) => <li key={d.id}>{d.name} — {formatDate(d.licenseExpiry)}</li>)}</ul>}
          </Card>
        </div>
        <div className="stack">
          <Card title="Top Vehicles — Net (this month)">
            <table className="table">
              <thead><tr><th>Vehicle</th><th className="num">Income</th><th className="num">Expense</th><th className="num">Net</th></tr></thead>
              <tbody>
                {top.length === 0 && <tr><td colSpan={4} className="table__empty">No vehicle yet.</td></tr>}
                {top.map(({ v, i, e }) => <tr key={v.id}><td>{v.number}</td><td className="num">{formatFixed(i)}</td><td className="num">{formatFixed(e)}</td><td className="num">{formatFixed(i - e)}</td></tr>)}
              </tbody>
            </table>
          </Card>
          <Card title="Recent Daily Collections" actions={<Link className="btn btn--outline btn--sm" to="/others/vehicle-management/collection-history">History</Link>}>
            <table className="table">
              <thead><tr><th>Date</th><th>Vehicle</th><th>Driver</th><th className="num">Deposit</th><th>Status</th></tr></thead>
              <tbody>
                {cols.slice(0, 10).map((c) => <tr key={c.id}><td>{formatDate(c.date)}</td><td>{c.vehicle}</td><td>{c.driver}</td><td className="num">{formatFixed(n(c.deposit))}</td><td>{statusPill(c.deposited ? 'Approved' : 'Pending', c.deposited ? 'green' : 'yellow')}</td></tr>)}
                {cols.length === 0 && <tr><td colSpan={5} className="table__empty">No collection yet.</td></tr>}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </>
  );
}

const blankVehicle = (): Omit<Vehicle, 'id'> => ({ number: '', model: '', dailyTarget: '', status: 'Active', purchaseDate: '', purchasePrice: '', note: '', photo: '', document: '', driverId: '' });

export function VehicleSetupPage() {
  const cars = vehicles.useRows((s) => s.rows);
  const people = drivers.useRows((s) => s.rows).filter((d) => d.status === 'Active');
  const [q, setQ] = useState('');
  const [assigning, setAssigning] = useState('');
  const shown = cars.filter((v) => `${v.number} ${v.model}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <RecordForm<Vehicle>
      title="Vehicle Setup"
      description="Add and manage vehicles"
      brandTitle={false}
      guide={false}
      collection={vehicles}
      refKey="number"
      noun="Vehicle"
      listPath="/others/vehicle-management"
      listLabel="Dashboard"
      print={false}
      submitLabel="Save"
      blank={blankVehicle}
      sections={[
        {
          cols: 4,
          fields: [
            { key: 'number', label: 'Vehicle Number', required: true, placeholder: 'e.g. Dhaka Metro-Cha-00-0001' },
            { key: 'model', label: 'Model', placeholder: 'e.g. Bajaj RE' },
            { key: 'dailyTarget', label: 'Daily Deposit Target', kind: 'number' },
            { key: 'status', label: 'Status', kind: 'select', options: ['Active', 'Inactive'] },
            { key: 'purchaseDate', label: 'Purchase Date', kind: 'date' },
            { key: 'purchasePrice', label: 'Purchase Price', kind: 'number' },
            { key: 'note', label: 'Note', placeholder: 'Optional note' },
            { key: 'photo', label: 'Vehicle Photo', kind: 'file', noPrint: true },
            { key: 'document', label: 'Vehicle Document (registration/paper)', kind: 'file', noPrint: true },
          ],
        },
      ]}
      aside={undefined}
    >
      {() => (
        <div className="stack">
          <Field label="Search Vehicle">{(id) => <TextInput id={id} placeholder="Vehicle no / model / driver..." value={q} onChange={(e) => setQ(e.target.value)} />}</Field>
          <table className="table">
            <thead><tr><th>Vehicle No</th><th>Model</th><th className="num">Daily Target</th><th>Current Driver</th><th>Status</th><th>Assign</th></tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={6} className="table__empty">No vehicle yet.</td></tr>}
              {shown.map((v) => (
                <tr key={v.id}>
                  <td>{v.number}</td><td>{v.model}</td><td className="num">{n(v.dailyTarget)}</td>
                  <td>{people.find((d) => d.id === v.driverId)?.name ?? ''}</td><td>{v.status}</td>
                  <td>
                    {assigning === v.id ? (
                      <Select aria-label={`Driver of ${v.number}`} placeholder="Driver" value={v.driverId} options={people.map((d) => ({ value: d.id, label: d.name }))} onChange={(e) => { vehicles.useRows.getState().update(v.id, { driverId: e.target.value }); setAssigning(''); toast('Driver assigned.'); }} />
                    ) : (
                      <Button small onClick={() => setAssigning(v.id)}>Assign</Button>
                    )}
                    <Button small aria-label={`Delete ${v.number}`} onClick={() => window.confirm('Delete this vehicle?') && vehicles.useRows.getState().remove(v.id)}>×</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </RecordForm>
  );
}

export function DriverSetupPage() {
  const people = drivers.useRows((s) => s.rows);
  const [q, setQ] = useState('');
  const shown = people.filter((d) => `${d.name} ${d.mobile}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <RecordForm<Driver>
      title="Driver Setup"
      description="Add and manage drivers"
      brandTitle={false}
      guide={false}
      collection={drivers}
      refKey="name"
      noun="Driver"
      listPath="/others/vehicle-management"
      listLabel="Dashboard"
      print={false}
      submitLabel="Save"
      blank={() => ({ name: '', mobile: '', nid: '', status: 'Active', licenseNo: '', licenseExpiry: '', joinDate: '', deposit: '', address: '', guarantor: '', guarantorMobile: '', note: '' })}
      sections={[
        {
          cols: 4,
          fields: [
            { key: 'name', label: 'Driver Name', required: true },
            { key: 'mobile', label: 'Mobile', kind: 'phone', placeholder: '01XXXXXXXXX' },
            { key: 'nid', label: 'National ID' },
            { key: 'status', label: 'Status', kind: 'select', options: ['Active', 'Inactive'] },
            { key: 'licenseNo', label: 'Driving License No' },
            { key: 'licenseExpiry', label: 'License Expiry', kind: 'date' },
            { key: 'joinDate', label: 'Joining Date', kind: 'date' },
            { key: 'deposit', label: 'Security Deposit', kind: 'number' },
            { key: 'address', label: 'Present Address' },
            { key: 'guarantor', label: 'Guarantor Name' },
            { key: 'guarantorMobile', label: 'Guarantor Mobile', kind: 'phone' },
            { key: 'note', label: 'Note' },
          ],
        },
      ]}
    >
      {() => (
        <div className="stack">
          <Field label="Search Driver">{(id) => <TextInput id={id} placeholder="Name / mobile..." value={q} onChange={(e) => setQ(e.target.value)} />}</Field>
          <table className="table">
            <thead><tr><th>Name</th><th>Mobile</th><th>License No</th><th>Status</th><th aria-label="Delete" /></tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={5} className="table__empty">No driver yet.</td></tr>}
              {shown.map((d) => (
                <tr key={d.id}><td>{d.name}</td><td>{d.mobile}</td><td>{d.licenseNo}</td><td>{d.status}</td><td><Button small aria-label={`Delete ${d.name}`} onClick={() => window.confirm('Delete this driver?') && drivers.useRows.getState().remove(d.id)}>×</Button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </RecordForm>
  );
}

export function DailyCollectionPage() {
  const cars = vehicles.useRows((s) => s.rows).filter((v) => v.status === 'Active');
  const people = drivers.useRows((s) => s.rows);
  return (
    <RecordForm<Collect>
      title="Daily Collection Entry"
      description="One vehicle at a time — safe for several people to submit together, on mobile or desktop."
      brandTitle={false}
      guide={false}
      collection={collections}
      refKey="vehicle"
      noun="Collection of"
      listPath="/others/vehicle-management/collection-history"
      listLabel="History"
      print={false}
      submitLabel="Save"
      blank={() => ({ date: isoDate(), vehicleId: '', vehicle: '', driverId: '', driver: '', status: 'Worked', deposit: '', expense: 0, deposited: false, remark: '', photo: '' })}
      derive={(d: Draft) => {
        const v = cars.find((x) => x.id === d.vehicleId);
        const driverId = String(d.driverId || v?.driverId || '');
        return { ...d, vehicle: v?.number ?? '', driverId, driver: people.find((p) => p.id === driverId)?.name ?? '', deposit: d.deposit === '' && v ? n(v.dailyTarget) : (d.deposit ?? '') };
      }}
      sections={(d) => [
        {
          cols: 3,
          fields: [
            { key: 'date', label: 'Date', kind: 'date', required: true },
            { key: 'vehicleId', label: 'Vehicle', kind: 'select', required: true, options: cars.map((v) => ({ value: v.id, label: v.number })) },
            { key: 'driverId', label: 'Driver', kind: 'select', options: people.map((p) => ({ value: p.id, label: p.name })) },
            ...(d.vehicleId
              ? [
                  { key: 'status', label: 'Status', kind: 'select' as const, options: ['Worked', 'Off', 'Breakdown'] },
                  { key: 'deposit', label: 'Deposit', kind: 'number' as const },
                  { key: 'expense', label: 'Daily Expense', kind: 'number' as const },
                  { key: 'remark', label: 'Remark' },
                  { key: 'photo', label: 'Photo', kind: 'file' as const, noPrint: true },
                ]
              : []),
          ],
        },
      ]}
    >
      {(d) => (d.vehicleId ? null : <p className="muted" style={{ textAlign: 'center' }}>↑ একটা গাড়ি সিলেক্ট করুন সেই গাড়ির আজকের জমা লিখতে।</p>)}
    </RecordForm>
  );
}

export function CollectionHistoryPage() {
  const rows = collections.useRows((s) => s.rows);
  const cars = vehicles.useRows((s) => s.rows);
  const [from, setFrom] = useState(addDays(isoDate(), -6));
  const [to, setTo] = useState(isoDate());
  const [vehicle, setVehicle] = useState('');
  const [status, setStatus] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const shown = rows.filter((r) => r.date >= from && r.date <= to && (!vehicle || r.vehicleId === vehicle) && (!status || (status === 'Deposited' ? r.deposited : !r.deposited)));
  const dep = shown.reduce((a, r) => a + n(r.deposit), 0);
  const exp = shown.reduce((a, r) => a + n(r.expense), 0);
  return (
    <>
      <PageHeader title="Daily Collection History" />
      <Card>
        <div className="stack">
          <div className="grid grid--4" style={{ alignItems: 'end' }}>
            <Field label="From">{(id) => <TextInput id={id} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
            <Field label="To">{(id) => <TextInput id={id} type="date" value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
            <Field label="Vehicle">{(id) => <Select id={id} value={vehicle} options={[{ value: '', label: '-- All Vehicles --' }, ...cars.map((v) => ({ value: v.id, label: v.number }))]} onChange={(e) => setVehicle(e.target.value)} />}</Field>
            <Field label="Status">{(id) => <Select id={id} value={status} options={[{ value: '', label: 'All' }, { value: 'Deposited', label: 'Deposited' }, { value: 'Pending', label: 'Pending' }]} onChange={(e) => setStatus(e.target.value)} />}</Field>
          </div>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Button variant="success" small disabled={picked.length === 0} onClick={() => { picked.forEach((id) => collections.useRows.getState().update(id, { deposited: true })); toast(`${picked.length} collection(s) marked as deposited.`); setPicked([]); }}>
              Mark Selected as Deposited
            </Button>
            <span className="chip-row"><span className="pill pill--yellow">Deposit: {formatFixed(dep)}</span><span className="pill pill--red">Expense: {formatFixed(exp)}</span><span className="pill pill--green">Net: {formatFixed(dep - exp)}</span></span>
          </div>
          <table className="table">
            <thead><tr><th><input type="checkbox" aria-label="Select all" checked={picked.length > 0 && picked.length === shown.length} onChange={(e) => setPicked(e.target.checked ? shown.map((r) => r.id) : [])} /></th><th>Date</th><th>Vehicle</th><th>Driver</th><th>Status</th><th className="num">Deposit</th><th className="num">Expense</th><th className="num">Net</th><th>Deposited?</th><th>Remark</th><th>Photo</th></tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={11} className="table__empty">No collection for these filters.</td></tr>}
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><input type="checkbox" aria-label={`Select ${r.vehicle} ${r.date}`} checked={picked.includes(r.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, r.id] : p.filter((x) => x !== r.id)))} /></td>
                  <td>{formatDate(r.date)}</td><td>{r.vehicle}</td><td>{r.driver}</td><td>{r.status}</td><td className="num">{formatFixed(n(r.deposit))}</td><td className="num">{formatFixed(n(r.expense))}</td><td className="num">{formatFixed(n(r.deposit) - n(r.expense))}</td>
                  <td>{r.deposited ? statusPill('Yes', 'green') : statusPill('No', 'yellow')}</td><td>{r.remark}</td><td>{r.photo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

export function ServiceExpensePage() {
  const cars = vehicles.useRows((s) => s.rows);
  const downs = downtimes.useRows((s) => s.rows);
  const types = [...new Set(serviceExpenses.useRows((s) => s.rows).map((e) => e.type).filter(Boolean))];
  return (
    <RecordForm<ServiceExpense>
      title="Service & Expense Entry"
      description="Repair, maintenance, tax, fine and other vehicle expenses"
      brandTitle={false}
      guide={false}
      collection={serviceExpenses}
      refPrefix="CNGSVC"
      refKey="voucher"
      noun="Expense"
      listPath="/others/vehicle-management/expense-list"
      listLabel="List"
      print={false}
      submitLabel="Save"
      blank={(voucher) => ({ voucher, date: isoDate(), vehicleId: '', vehicle: '', type: '', amount: '', paidBy: 'Owner', payStatus: 'Paid', downtime: '', mechanic: '', billNo: '', description: '', photo: '' })}
      derive={(d) => ({ ...d, vehicle: cars.find((v) => v.id === d.vehicleId)?.number ?? '' })}
      validate={(d) => (n(d.amount) > 0 ? null : 'Amount must be more than zero.')}
      sections={[
        {
          cols: 4,
          fields: [
            { key: 'voucher', label: 'Voucher No', kind: 'readonly' },
            { key: 'date', label: 'Date', kind: 'date' },
            { key: 'vehicleId', label: 'Vehicle', kind: 'select', required: true, options: cars.map((v) => ({ value: v.id, label: v.number })) },
            { key: 'type', label: 'Expense Type', required: true, placeholder: 'Pick from list or type a new one', hint: types.length ? `Saved: ${types.join(', ')}` : 'Not in the list? Just type it — it will be saved for next time.' },
            { key: 'amount', label: 'Amount', kind: 'number', required: true },
            { key: 'paidBy', label: 'Paid By', kind: 'select', options: ['Owner', 'Driver'] },
            { key: 'payStatus', label: 'Payment Status', kind: 'select', options: ['Paid', 'Due'] },
            { key: 'downtime', label: 'Link to Downtime (optional)', kind: 'select', options: downs.map((d) => ({ value: d.id, label: `${d.vehicle} · ${formatDate(d.from)}` })) },
            { key: 'mechanic', label: 'Supplier / Mechanic' },
            { key: 'billNo', label: 'Bill No' },
            { key: 'description', label: 'Description', placeholder: 'e.g. Engine oil change' },
            { key: 'photo', label: 'Bill / Receipt Photo (optional)', kind: 'file', noPrint: true },
          ],
        },
      ]}
    />
  );
}

export function ServiceExpenseListPage() {
  const cars = vehicles.useRows((s) => s.rows);
  const [vehicle, setVehicle] = useState('');
  return (
    <RecordList<ServiceExpense>
      title="Service & Expense List"
      description="Repair, maintenance, tax and fine entries"
      collection={serviceExpenses}
      addLabel="Add Service / Expense"
      addPath="/others/vehicle-management/expense"
      remove
      dateOf={(e) => e.date}
      initial={{ text: '', from: addDays(isoDate(), -29), to: isoDate() }}
      textOf={(e) => `${e.vehicle} ${e.type} ${e.mechanic}`}
      where={(e) => !vehicle || e.vehicleId === vehicle}
      placeholder="Vehicle / type / mechanic"
      above={<Select aria-label="Vehicle" value={vehicle} options={[{ value: '', label: '-- All Vehicles --' }, ...cars.map((v) => ({ value: v.id, label: v.number }))]} onChange={(e) => setVehicle(e.target.value)} />}
      columns={[
        { header: 'V.No', cell: (e) => mutedCell(e.voucher) },
        { header: 'Date', cell: (e) => formatDate(e.date) },
        { header: 'Vehicle', cell: (e) => e.vehicle, text: (e) => e.vehicle },
        { header: 'Type', cell: (e) => e.type },
        { header: 'Description', cell: (e) => mutedCell(e.description) },
        { header: 'Mechanic', cell: (e) => mutedCell(e.mechanic) },
        { header: 'Amount', numeric: true, cell: (e) => formatFixed(n(e.amount)) },
        { header: 'Paid By', cell: (e) => e.paidBy },
        { header: 'Status', cell: (e) => statusPill(e.payStatus, e.payStatus === 'Paid' ? 'green' : 'yellow') },
      ]}
    />
  );
}

export function DowntimePage() {
  const cars = vehicles.useRows((s) => s.rows);
  const people = drivers.useRows((s) => s.rows);
  return (
    <RecordForm<Downtime>
      title="Vehicle Downtime Entry"
      description="Record why and for how long a vehicle was off the road"
      brandTitle={false}
      guide={false}
      collection={downtimes}
      refKey="vehicle"
      noun="Downtime of"
      listPath="/others/vehicle-management/downtime-list"
      listLabel="List"
      print={false}
      submitLabel="Save"
      blank={() => ({ vehicleId: '', vehicle: '', driver: '', from: isoDate(), restarted: '', type: 'Full Day', reason: 'Engine Problem', loss: '', note: '', photo: '' })}
      derive={(d) => {
        const v = cars.find((x) => x.id === d.vehicleId);
        const days = d.restarted ? Math.max(1, Math.round((Date.parse(String(d.restarted)) - Date.parse(String(d.from))) / 86400000) + 1) : 1;
        return { ...d, vehicle: v?.number ?? '', driver: people.find((p) => p.id === v?.driverId)?.name ?? '', loss: d.loss === '' || d.loss === undefined ? (v ? n(v.dailyTarget) * days : '') : d.loss };
      }}
      sections={[
        {
          cols: 4,
          fields: [
            { key: 'vehicleId', label: 'Vehicle', kind: 'select', required: true, options: cars.map((v) => ({ value: v.id, label: v.number })) },
            { key: 'from', label: 'Down From', kind: 'date', required: true },
            { key: 'restarted', label: 'Restarted On (leave blank if still down)', kind: 'date' },
            { key: 'type', label: 'Downtime Type', kind: 'select', options: ['Full Day', 'Half Day', 'Hours'] },
            { key: 'reason', label: 'Reason', kind: 'select', options: ['Engine Problem', 'Accident', 'Tyre / Puncture', 'Driver Absent', 'Government / Fitness', 'Other'] },
            { key: 'loss', label: 'Potential Income Loss', kind: 'number', hint: 'Defaults to Daily Deposit Target x days down; editable.' },
            { key: 'note', label: 'Note' },
            { key: 'photo', label: 'Damage / Issue Photo (optional)', kind: 'file', noPrint: true },
          ],
        },
      ]}
    />
  );
}

export function DowntimeListPage() {
  return (
    <RecordList<Downtime>
      title="Vehicle Downtime List"
      description="Every time a vehicle was off the road"
      collection={downtimes}
      addLabel="Add Downtime"
      addPath="/others/vehicle-management/downtime"
      remove
      dateOf={(d) => d.from}
      initial={{ text: '', from: addDays(isoDate(), -29), to: isoDate() }}
      textOf={(d) => `${d.vehicle} ${d.driver} ${d.reason}`}
      columns={[
        { header: 'Vehicle', cell: (d) => d.vehicle, text: (d) => d.vehicle },
        { header: 'Driver', cell: (d) => mutedCell(d.driver) },
        { header: 'Down From', cell: (d) => formatDate(d.from) },
        { header: 'Restarted', cell: (d) => (d.restarted ? formatDate(d.restarted) : statusPill('Still down', 'red')) },
        { header: 'Days', numeric: true, cell: (d) => (d.restarted ? Math.max(1, Math.round((Date.parse(d.restarted) - Date.parse(d.from)) / 86400000) + 1) : '') },
        { header: 'Reason', cell: (d) => d.reason },
        { header: 'Type', cell: (d) => mutedCell(d.type) },
        { header: 'Potential Loss', numeric: true, cell: (d) => formatFixed(n(d.loss)) },
      ]}
    />
  );
}

const VEHICLE_REPORTS: ReportDef[] = [
  {
    id: 'monthly',
    label: 'Monthly Summary',
    run: (r) => {
      const cols = collections.all().filter((c) => inRange(c.date, r));
      const months = [...new Set(cols.map((c) => c.date.slice(0, 7)))].sort();
      return { columns: ['Month', 'Deposit', 'Daily Expense', 'Net'], rows: months.map((m) => { const x = cols.filter((c) => c.date.startsWith(m)); const d = x.reduce((a, c) => a + n(c.deposit), 0); const e = x.reduce((a, c) => a + n(c.expense), 0); return [m, d, e, d - e]; }) };
    },
  },
  {
    id: 'vehicle',
    label: 'Vehicle-wise',
    run: (r) => ({ columns: ['Vehicle', 'Deposit', 'Expense', 'Net'], rows: vehicles.all().map((v) => { const d = collections.all().filter((c) => c.vehicleId === v.id && inRange(c.date, r)).reduce((a, c) => a + n(c.deposit), 0); const e = serviceExpenses.all().filter((x) => x.vehicleId === v.id && inRange(x.date, r)).reduce((a, x) => a + n(x.amount), 0); return [v.number, d, e, d - e]; }) }),
  },
  {
    id: 'driver',
    label: 'Driver-wise',
    run: (r) => ({ columns: ['Driver', 'Days', 'Deposit'], rows: drivers.all().map((p) => { const x = collections.all().filter((c) => c.driverId === p.id && inRange(c.date, r)); return [p.name, x.length, x.reduce((a, c) => a + n(c.deposit), 0)]; }) }),
  },
];
export const VehicleReportsPage = () => <ReportPicker title="Vehicle Reports" description="Explore vehicle-fleet reports from here." reports={VEHICLE_REPORTS} backPath="/others/vehicle-management" />;
