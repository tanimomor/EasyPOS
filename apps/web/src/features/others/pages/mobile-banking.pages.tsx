import { ClipboardList, Plus, Scale, Settings, BookOpen, ChartBar, PhoneCall } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Field, NumberInput, Select, Switch, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { RecordForm } from '@/shared/ui/record-form';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { ReportPicker, type ReportDef } from '@/shared/ui/report-picker';
import { Modal } from '@/shared/ui/modal';
import { monthStart } from '@/shared/lib/local-collection';
import { toast, toastError } from '@/shared/ui/toast';
import { effectOf, MB_TYPES, recordEntry, serviceBalance, useHandCash, useMbServices } from '../mb-logic';
import { mbEntries, mbPeople, mbServices, mbSettings, type MbEntry, type MbPerson, type MbService } from '../others-data';

const n = (v: unknown) => Number(v) || 0;
const stamp = () => `${isoDate()} ${new Date().toTimeString().slice(0, 5)}`;
const TYPE_PILL: Record<string, 'green' | 'yellow' | 'neutral'> = { 'Cash In': 'green', 'Cash Out': 'yellow' };

export function MobileBankingDashboardPage() {
  const services = useMbServices();
  const entries = mbEntries.useRows((s) => s.rows);
  const people = mbPeople.useRows((s) => s.rows);
  const hand = useHandCash();
  const today = isoDate();
  const day = entries.filter((e) => e.at.startsWith(today));
  const month = entries.filter((e) => e.at.slice(0, 10) >= monthStart(today));
  const receivable = people.filter((p) => p.kind === 'Receivable');
  const payable = people.filter((p) => p.kind === 'Payable');
  const sum = (xs: Array<{ amount: number }>) => xs.reduce((a, b) => a + b.amount, 0);
  const tiles: Array<[string, string, typeof Plus]> = [
    ['Add Transaction', '/others/mobile-banking/transaction', Plus],
    ['Transaction List', '/others/mobile-banking/transaction-list', ClipboardList],
    ['Day-End Check', '/others/mobile-banking/day-end', Scale],
    ['Due Book', '/others/mobile-banking/due-book', BookOpen],
    ['Reports', '/others/mobile-banking/reports', ChartBar],
    ['Setup', '/others/mobile-banking/wallet-setup', Settings],
  ];
  const figure = (label: string, value: number, note: string, tone?: 'good' | 'bad') => (
    <div className="card stat" key={label}>
      <div>
        <p className="stat__label">{label}</p>
        <p className="stat__value" style={tone ? { color: tone === 'good' ? 'var(--color-success)' : 'var(--color-danger)' } : undefined}>{formatFixed(value)}</p>
        <p className="stat__note">{note}</p>
      </div>
    </div>
  );
  return (
    <>
      <section className="hub hub--violet">
        <h1 className="hub__title">
          <PhoneCall size={18} aria-hidden="true" /> Mobile Banking Dashboard
        </h1>
        <p className="hub__sub">This month {monthStart(today)} – {today}</p>
        <div className="hub__actions">
          {tiles.map(([text, to, Icon]) => (
            <Link key={to} to={to}>
              <Icon size={18} aria-hidden="true" /> {text}
            </Link>
          ))}
        </div>
      </section>
      <div className="stat-row">
        {figure('Hand Cash', hand, 'cash of this module')}
        {figure("Today's Profit", sum(day.map((e) => ({ amount: e.profit }))), `${day.length} entries today`)}
        {figure('This Month Profit', sum(month.map((e) => ({ amount: e.profit }))), `${monthStart(today)} – ${today}`)}
        {figure('Receivable', sum(receivable), `${receivable.length} person(s) owe you`, 'good')}
        {figure('Payable', sum(payable), `you owe ${payable.length} person(s)`, 'bad')}
      </div>
      <div className="stat-row">
        {services.map((s) => (
          <div key={s.id} className="card stat">
            <div>
              <p className="stat__label">
                {s.name} {statusPill(s.type, s.type === 'Recharge' ? 'yellow' : 'blue')}
              </p>
              <p className="stat__value">{formatFixed(serviceBalance(s, entries))}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid--2">
        <Card title={<>Today by Service <span className="badge badge--neutral">{day.length}</span></>}>
          {day.length === 0 ? <p className="muted">No entry today yet.</p> : <ul>{services.map((s) => day.some((e) => e.serviceId === s.id) && <li key={s.id}>{s.name}: {day.filter((e) => e.serviceId === s.id).length} entries</li>)}</ul>}
        </Card>
        <Card title="Recent Entries" actions={<Link to="/others/mobile-banking/transaction-list">View all</Link>}>
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Type</th><th>Service</th><th className="num">Amount</th><th className="num">Profit</th></tr>
            </thead>
            <tbody>
              {entries.slice(0, 5).map((e) => (
                <tr key={e.id}><td>{e.at}</td><td>{e.type}</td><td>{e.service}</td><td className="num">{formatFixed(e.amount)}</td><td className="num">{formatFixed(e.profit)}</td></tr>
              ))}
              {entries.length === 0 && <tr><td colSpan={5} className="table__empty">No entry yet.</td></tr>}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}

export function MbTransactionEntryPage() {
  const services = useMbServices().filter((s) => s.active);
  const entries = mbEntries.useRows((s) => s.rows);
  const hand = useHandCash();
  const [type, setType] = useState<string>('Cash In');
  const [serviceId, setServiceId] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [profit, setProfit] = useState<number | ''>('');
  const [due, setDue] = useState(false);
  const [more, setMore] = useState(false);
  const [refNo, setRefNo] = useState('');
  const [note, setNote] = useState('');
  const [party, setParty] = useState('');
  const [mobile, setMobile] = useState('');
  const service = services.find((s) => s.id === (serviceId || services[0]?.id));
  const today = entries.filter((e) => e.at.startsWith(isoDate()));
  const fx = effectOf(type, n(amount));
  const before = service ? serviceBalance(service, entries) : 0;

  const reset = () => {
    setAmount('');
    setProfit('');
    setDue(false);
    setRefNo('');
    setNote('');
    setParty('');
    setMobile('');
  };
  const submit = () => {
    if (!service && type !== 'Due Collect' && type !== 'Due Pay') return toastError('Service is required.');
    if (!(n(amount) > 0) && type !== 'Balance Adjust') return toastError('Amount is required.');
    if (due && !party.trim()) return toastError('Party name is required for a due entry.');
    const cash = due ? 0 : fx.cash;
    recordEntry(
      { at: stamp(), type, serviceId: service?.id ?? '', service: service?.name ?? '', party: party.trim(), amount: n(amount), profit: n(profit), cash, serviceDelta: fx.service, due: due ? n(amount) : 0, refNo, invoice: `MB-${isoDate().replaceAll('-', '')}.${entries.length + 1}`, note, entry: 'Demo' },
      { name: party.trim(), mobile },
    );
    toast(`${type} saved.`);
    reset();
  };

  return (
    <>
      <PageHeader title="Add Transaction" description="Mobile Banking & Recharge entry" brandTitle />
      <Card>
        <div className="stack">
          <div>
            <p className="field__label">Type</p>
            <div className="type-picker" role="group" aria-label="Type">
              {MB_TYPES.map((t) => (
                <Button key={t} small variant={type === t ? 'primary' : 'brand-outline'} aria-pressed={type === t} onClick={() => setType(t)}>
                  {t}
                </Button>
              ))}
            </div>
          </div>
          {type !== 'Due Collect' && type !== 'Due Pay' && (
            <div>
              <p className="field__label">Service</p>
              <div className="type-picker" role="group" aria-label="Service">
                {services.map((s) => (
                  <Button key={s.id} small variant={service?.id === s.id ? 'dark' : 'outline'} aria-pressed={service?.id === s.id} onClick={() => setServiceId(s.id)}>
                    {s.name}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <p className="muted">
            {service ? `${service.name}: ${formatFixed(before)} → ${formatFixed(before + fx.service)}  |  ` : ''}Hand Cash: {formatFixed(hand)} → {formatFixed(hand + (due ? 0 : fx.cash))}
          </p>
          <div className="grid grid--3">
            <Field label="Amount" required>{(id) => <NumberInput id={id} min={0} value={amount} onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Profit / Commission">{(id) => <NumberInput id={id} min={0} value={profit} onChange={(e) => setProfit(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <label className="check" style={{ alignSelf: 'end' }}><Switch label="Due" checked={due} onChange={setDue} /> Due</label>
          </div>
          {(due || type === 'Due Collect' || type === 'Due Pay') && (
            <div className="grid grid--2">
              <Field label="Party Name" required>{(id) => <TextInput id={id} value={party} onChange={(e) => setParty(e.target.value)} />}</Field>
              <Field label="Mobile">{(id) => <TextInput id={id} inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} />}</Field>
            </div>
          )}
          <div>
            <Button small variant="outline" aria-expanded={more} onClick={() => setMore(!more)}>▾ More (Ref No, Note)</Button>
          </div>
          {more && (
            <div className="grid grid--2">
              <Field label="Ref No">{(id) => <TextInput id={id} value={refNo} onChange={(e) => setRefNo(e.target.value)} />}</Field>
              <Field label="Note">{(id) => <TextInput id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
            </div>
          )}
        </div>
      </Card>
      <div className="row">
        <Button variant="primary" onClick={submit}>Submit</Button>
        <Button variant="success" onClick={reset}>New</Button>
        <Link className="btn btn--dark" to="/others/mobile-banking/transaction-list">View</Link>
      </div>
      <section className="card table-card">
        <header className="card__head">
          <strong>Today's Entries</strong>
          <span className="muted">Entries: {today.length} | Profit: {formatFixed(today.reduce((a, e) => a + e.profit, 0))} | Hand Cash: {formatFixed(hand)}</span>
        </header>
        <table className="table">
          <thead><tr><th>Time</th><th>Type</th><th>Service</th><th>Party</th><th className="num">Amount</th><th className="num">Profit</th><th>Action</th></tr></thead>
          <tbody>
            {today.length === 0 && <tr><td colSpan={7} className="table__empty">No entry today yet.</td></tr>}
            {today.map((e) => (
              <tr key={e.id}>
                <td>{e.at.slice(11)}</td><td>{e.type}</td><td>{e.service}</td><td>{e.party}</td><td className="num">{formatFixed(e.amount)}</td><td className="num">{formatFixed(e.profit)}</td>
                <td><Button small aria-label={`Delete ${e.type} ${e.amount}`} onClick={() => window.confirm('Delete this entry?') && mbEntries.useRows.getState().remove(e.id)}>×</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

export function MbTransactionListPage() {
  const entries = mbEntries.useRows((s) => s.rows);
  return (
    <RecordList<MbEntry>
      title="Transaction List"
      description="Mobile Banking & Recharge entries"
      collection={mbEntries}
      addLabel="Add Transaction"
      addPath="/others/mobile-banking/transaction"
      edit={false}
      remove
      dateOf={(e) => e.at}
      textOf={(e) => `${e.type} ${e.service} ${e.party} ${e.refNo} ${e.invoice}`}
      above={<p className="muted">Entries: {entries.length} | Profit: {formatFixed(entries.reduce((a, e) => a + e.profit, 0))}</p>}
      columns={[
        { header: 'Date', cell: (e) => mutedCell(e.at) },
        { header: 'Type', cell: (e) => statusPill(e.type, TYPE_PILL[e.type] ?? 'neutral') },
        { header: 'Service', cell: (e) => e.service, text: (e) => e.service },
        { header: 'Party', cell: (e) => mutedCell(e.party) },
        { header: 'Amount', numeric: true, cell: (e) => formatFixed(e.amount) },
        { header: 'Cash', numeric: true, cell: (e) => formatFixed(e.cash) },
        { header: 'Due', numeric: true, cell: (e) => formatFixed(e.due) },
        { header: 'Profit', numeric: true, cell: (e) => formatFixed(e.profit) },
        { header: 'Ref No', cell: (e) => mutedCell(e.refNo) },
        { header: 'Invoice No', cell: (e) => mutedCell(e.invoice) },
        { header: 'Entry', cell: (e) => mutedCell(e.entry) },
      ]}
    />
  );
}

export function MbDayEndPage() {
  const services = useMbServices();
  const entries = mbEntries.useRows((s) => s.rows);
  const hand = useHandCash();
  const [real, setReal] = useState<Record<string, number | ''>>({});
  const rows = [...services.map((s) => ({ key: s.id, name: s.name, soft: serviceBalance(s, entries), service: s as MbService | null })), { key: 'hand', name: 'Hand Cash', soft: hand, service: null as MbService | null }];

  const adjust = () => {
    let made = 0;
    rows.forEach((r) => {
      const v = real[r.key];
      if (v === '' || v === undefined) return;
      const diff = n(v) - r.soft;
      if (diff === 0) return;
      made++;
      recordEntry({ at: stamp(), type: 'Balance Adjust', serviceId: r.service?.id ?? '', service: r.name, party: '', amount: diff, profit: 0, cash: r.service ? 0 : diff, serviceDelta: r.service ? diff : 0, due: 0, refNo: '', invoice: '', note: 'Day-end balance check', entry: 'Demo' });
    });
    toast(made ? `${made} balance adjustment(s) saved.` : 'No difference to adjust.');
    setReal({});
  };

  return (
    <>
      <PageHeader title="Day-End Balance Check" description='Type the real balance of each service and hand cash - any difference is adjusted in one click' brandTitle />
      <Card>
        <p className="muted">Leave a line empty to skip it. Each difference becomes one "Balance Adjust" entry (it never changes profit) and can be deleted from the Transaction List.</p>
        <table className="table">
          <thead><tr><th>Service</th><th className="num">Software Balance</th><th className="num">Real Balance</th><th className="num">Difference</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const v = real[r.key];
              return (
                <tr key={r.key}>
                  <td>{r.key === 'hand' ? <b>{r.name}</b> : r.name}</td>
                  <td className="num">{formatFixed(r.soft)}</td>
                  <td className="num"><NumberInput aria-label={`Real balance of ${r.name}`} placeholder={r.key === 'hand' ? 'real cash' : 'real balance'} value={v ?? ''} onChange={(e) => setReal((x) => ({ ...x, [r.key]: e.target.value === '' ? '' : Number(e.target.value) }))} /></td>
                  <td className="num">{v === '' || v === undefined ? '—' : formatFixed(n(v) - r.soft)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <div className="row">
        <Button variant="primary" onClick={adjust}>Adjust</Button>
        <Link className="btn btn--dark" to="/others/mobile-banking">Dashboard</Link>
      </div>
    </>
  );
}

export function MbDueBookPage() {
  const people = mbPeople.useRows((s) => s.rows);
  const [filter, setFilter] = useState<'With Due' | 'Receivable' | 'Payable' | 'All'>('With Due');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [kind, setKind] = useState<MbPerson['kind']>('Receivable');
  const [amount, setAmount] = useState<number | ''>('');
  const rec = people.filter((p) => p.kind === 'Receivable').reduce((a, p) => a + p.amount, 0);
  const pay = people.filter((p) => p.kind === 'Payable').reduce((a, p) => a + p.amount, 0);
  const shown = people.filter((p) => (filter === 'All' ? true : filter === 'With Due' ? p.amount > 0 : p.kind === filter));
  const save = () => {
    if (!name.trim()) return toastError('Name is required.');
    mbPeople.useRows.getState().add({ name: name.trim(), mobile, kind, amount: n(amount), lastEntry: stamp(), active: true });
    setAdding(false);
    setName('');
    setMobile('');
    setAmount('');
  };
  return (
    <>
      <PageHeader title="Due Book" description="Who owes you (Receivable) and whom you owe (Payable)" brandTitle actions={<Button variant="primary" icon={<Plus size={16} />} onClick={() => setAdding(true)}>Add Person</Button>} />
      <div className="stat-row">
        <div className="card stat"><div><p className="stat__label">Receivable (you get)</p><p className="stat__value" style={{ color: 'var(--color-success)' }}>{formatFixed(rec)}</p></div></div>
        <div className="card stat"><div><p className="stat__label">Payable (you give)</p><p className="stat__value" style={{ color: 'var(--color-danger)' }}>{formatFixed(pay)}</p></div></div>
        <div className="card stat"><div><p className="stat__label">Net</p><p className="stat__value">{formatFixed(rec - pay)}</p></div></div>
      </div>
      <div className="chip-row">
        {(['With Due', 'Receivable', 'Payable', 'All'] as const).map((f) => (
          <Button key={f} small variant={filter === f ? 'primary' : 'outline'} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}{f !== 'With Due' ? ` (${f === 'All' ? people.length : people.filter((p) => p.kind === f).length})` : ''}
          </Button>
        ))}
      </div>
      <section className="card table-card">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>#</th><th>Name</th><th>Mobile</th><th>Type</th><th className="num">Receivable</th><th className="num">Payable</th><th>Last Entry</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={9} className="table__empty">No data available in table</td></tr>}
              {shown.map((p, i) => (
                <tr key={p.id}>
                  <td>{i + 1}</td><td>{p.name}</td><td>{p.mobile}</td><td>{p.kind}</td>
                  <td className="num">{p.kind === 'Receivable' ? formatFixed(p.amount) : ''}</td><td className="num">{p.kind === 'Payable' ? formatFixed(p.amount) : ''}</td>
                  <td>{p.lastEntry}</td><td>{p.amount > 0 ? statusPill('Due', 'yellow') : statusPill('Settled', 'green')}</td>
                  <td><Button small aria-label={`Delete ${p.name}`} onClick={() => window.confirm('Delete this person?') && mbPeople.useRows.getState().remove(p.id)}>×</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {adding && (
        <Modal title="Add Person" onClose={() => setAdding(false)} footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}>
          <div className="stack">
            <Field label="Name" required>{(id) => <TextInput id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <Field label="Mobile">{(id) => <TextInput id={id} value={mobile} onChange={(e) => setMobile(e.target.value)} />}</Field>
            <Field label="Type">{(id) => <Select id={id} value={kind} options={[{ value: 'Receivable', label: 'Receivable (they owe me)' }, { value: 'Payable', label: 'Payable (I owe them)' }]} onChange={(e) => setKind(e.target.value as MbPerson['kind'])} />}</Field>
            <Field label="Opening amount">{(id) => <NumberInput id={id} min={0} value={amount} onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
          </div>
        </Modal>
      )}
    </>
  );
}

const inside = (at: string, r: { from: string; to: string }) => (!r.from || at.slice(0, 10) >= r.from) && (!r.to || at.slice(0, 10) <= r.to);
const MB_REPORTS: ReportDef[] = [
  {
    id: 'summary',
    label: 'Service-wise Summary (entries, amount, profit)',
    run: (r) => {
      const rows = mbEntries.all().filter((e) => inside(e.at, r));
      return { columns: ['Service', 'Entries', 'Amount', 'Profit'], rows: [...new Set(rows.map((e) => e.service))].map((s) => [s, rows.filter((e) => e.service === s).length, rows.filter((e) => e.service === s).reduce((a, e) => a + e.amount, 0), rows.filter((e) => e.service === s).reduce((a, e) => a + e.profit, 0)]) };
    },
  },
  { id: 'register', label: 'Transaction Register', run: (r) => ({ columns: ['Date', 'Type', 'Service', 'Party', 'Amount', 'Profit'], rows: mbEntries.all().filter((e) => inside(e.at, r)).map((e) => [e.at, e.type, e.service, e.party, e.amount, e.profit]) }) },
  { id: 'ledger', label: 'Service / Hand Cash Ledger', run: (r) => ({ columns: ['Date', 'Service', 'Type', 'Service Change', 'Cash Change'], rows: mbEntries.all().filter((e) => inside(e.at, r)).map((e) => [e.at, e.service, e.type, e.serviceDelta, e.cash]) }) },
  {
    id: 'closing',
    label: 'Daily Closing (opening, in, out, closing)',
    run: (r) => {
      const all = mbEntries.all();
      const opening = (mbSettings.all()[0]?.handCashOpening ?? 0) + all.filter((e) => r.from && e.at.slice(0, 10) < r.from).reduce((a, e) => a + e.cash, 0);
      const within = all.filter((e) => inside(e.at, r));
      const inn = within.filter((e) => e.cash > 0).reduce((a, e) => a + e.cash, 0);
      const out = within.filter((e) => e.cash < 0).reduce((a, e) => a - e.cash, 0);
      return { columns: ['Opening', 'In', 'Out', 'Closing'], rows: [[opening, inn, out, opening + inn - out]] };
    },
  },
  { id: 'due', label: 'Due Statement (as on To Date)', run: () => ({ columns: ['Name', 'Mobile', 'Type', 'Amount'], rows: mbPeople.all().filter((p) => p.amount > 0).map((p) => [p.name, p.mobile, p.kind, p.amount]) }) },
  { id: 'party', label: 'Party Ledger (one person)', run: (r) => ({ columns: ['Date', 'Party', 'Type', 'Amount', 'Due'], rows: mbEntries.all().filter((e) => e.party && inside(e.at, r)).map((e) => [e.at, e.party, e.type, e.amount, e.due]) }) },
];

export const MbReportsPage = () => <ReportPicker title="Mobile Banking Report" description="Explore Mobile Banking & Recharge reports from here." reports={MB_REPORTS} backPath="/others/mobile-banking" dateFilter defaultFrom="today" />;

export function MbSetupPage() {
  const services = useMbServices();
  const entries = mbEntries.useRows((s) => s.rows);
  const settings = mbSettings.useRows((s) => s.rows)[0];
  const hand = useHandCash();
  const [opening, setOpening] = useState<number | ''>(settings?.handCashOpening ?? 0);
  const [date, setDate] = useState(settings?.handCashDate ?? monthStart());
  const saveHand = () => {
    if (settings) mbSettings.useRows.getState().update(settings.id, { handCashOpening: n(opening), handCashDate: date });
    else mbSettings.useRows.getState().add({ handCashOpening: n(opening), handCashDate: date });
    toast('Opening hand cash saved.');
  };
  return (
    <>
      <PageHeader title="Wallet & Opening Setup" description="Opening hand cash and your bKash, Nagad, Rocket, Upay, Flexiload and card services" brandTitle />
      <p className="record__warning">Give each opening balance once: the real balance on the day you start. After that every entry changes the balances by itself.</p>
      <Card title="Opening Hand Cash">
        <div className="grid grid--4" style={{ alignItems: 'end' }}>
          <Field label="Opening Hand Cash">{(id) => <NumberInput id={id} min={0} value={opening} onChange={(e) => setOpening(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
          <Field label="Opening Date">{(id) => <TextInput id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label="Hand Cash Now">{(id) => <input id={id} className="input" readOnly value={formatFixed(hand)} />}</Field>
          <Button variant="primary" onClick={saveHand}>Save</Button>
        </div>
      </Card>
      <MbServiceForm />
      <section className="card table-card">
        <header className="card__head"><strong>Services</strong></header>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>#</th><th>Service</th><th>Type</th><th>Number</th><th className="num">Opening</th><th className="num">Balance Now</th><th className="num">Entries</th><th>Status</th></tr></thead>
            <tbody>
              {services.map((s, i) => (
                <tr key={s.id}>
                  <td>{i + 1}</td><td>{s.name}</td><td>{s.type}</td><td>{s.number}</td>
                  <td className="num">{formatFixed(n(s.opening))}</td><td className="num">{formatFixed(serviceBalance(s, entries))}</td>
                  <td className="num">{entries.filter((e) => e.serviceId === s.id).length}</td>
                  <td><Button small variant={s.active ? 'success' : 'outline'} onClick={() => mbServices.useRows.getState().update(s.id, { active: !s.active })}>{s.active ? 'Active' : 'Inactive'}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function MbServiceForm() {
  return (
    <RecordForm<MbService>
      title="Add Service"
      brandTitle={false}
      guide={false}
      collection={mbServices}
      refKey="name"
      noun="Service"
      listPath="/others/mobile-banking"
      listLabel="Dashboard"
      print={false}
      newButton={false}
      blank={() => ({ name: '', type: 'Mobile Banking', number: '', opening: 0, openingDate: isoDate(), order: '', active: true })}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'name', label: 'Service Name', required: true, placeholder: 'e.g. bKash, Nagad, GP Load' },
            { key: 'type', label: 'Type', kind: 'select', options: ['Mobile Banking', 'Recharge'] },
            { key: 'number', label: 'Number (agent / SIM)' },
            { key: 'opening', label: 'Opening Balance', kind: 'number' },
            { key: 'openingDate', label: 'Opening Date', kind: 'date' },
            { key: 'order', label: 'Order', kind: 'number', placeholder: 'auto' },
            { key: 'active', label: 'Active', kind: 'check' },
          ],
        },
      ]}
    />
  );
}
