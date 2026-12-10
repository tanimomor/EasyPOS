import { AlertTriangle, CheckCircle2, Clock, Inbox, Loader, Plus, RefreshCw, Save, Send, Truck, List as ListIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ItemPicker, type Item } from '@/features/items';
import { ClientPicker, type Client } from '@/features/clients';
import { messageOf } from '@/shared/api/http';
import { formatDate, isoDate } from '@/shared/lib/format';
import { nextRef } from '@/shared/lib/local-collection';
import { Button } from '@/shared/ui/button';
import { Field, NumberInput, Select, TextInput } from '@/shared/ui/field';
import { Card } from '@/shared/ui/card';
import { PageHeader } from '@/shared/ui/page-header';
import { dateCell, mutedCell, RecordList } from '@/shared/ui/record-list';
import { ReportPicker, type ReportDef } from '@/shared/ui/report-picker';
import { StatCard, StatRow } from '@/shared/ui/stat-card';
import { toast, toastError } from '@/shared/ui/toast';
import { addDays } from '../dates';
import { receiveWarrantyBatch, warranties, type Warranty } from '../others-data';

const n = (v: unknown) => Number(v) || 0;
const STATUS_TONE = { Pending: 'blue', Sent: 'yellow', Returned: 'neutral', Delivered: 'green' } as const;
const wpill = (s: Warranty['status']) => <span className={`pill pill--${STATUS_TONE[s]}`}>{s}</span>;
const nowStamp = () => `${isoDate()} ${new Date().toTimeString().slice(0, 5)}`;
const label = (w: Warranty) => `${w.wid} · ${w.item} · ${w.serial || 'no serial'} · ${w.customer}`;

/** The row of buttons under a step: New and View (the list). */
function StepButtons({ onNew, extra }: { onNew: () => void; extra?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="row">
      {extra}
      <Button variant="success" icon={<Plus size={16} />} onClick={onNew}>
        New
      </Button>
      <Button variant="dark" icon={<ListIcon size={16} />} onClick={() => navigate('/others/warranty/list')}>
        View
      </Button>
    </div>
  );
}

export function WarrantyDashboardPage() {
  const rows = warranties.useRows((s) => s.rows);
  const by = (s: Warranty['status']) => rows.filter((w) => w.status === s);
  const old = rows.filter((w) => w.status !== 'Delivered' && w.date.slice(0, 10) <= addDays(isoDate(), -30));
  const soon = rows.filter((w) => w.status !== 'Delivered' && w.date.slice(0, 10) > addDays(isoDate(), -30) && w.date.slice(0, 10) <= addDays(isoDate(), -25));
  const active = rows.filter((w) => w.status !== 'Delivered');
  const latest = rows.slice(0, 5);
  const actions: Array<[string, string, typeof Inbox]> = [
    ['Receive Warranty', '/others/warranty/received', Inbox],
    ['Send to Supplier', '/others/warranty/sent-to-supplier', Send],
    ['Return from Supplier', '/others/warranty/returned-from-supplier', RefreshCw],
    ['Deliver to Customer', '/others/warranty/delivered-to-customer', Truck],
    ['View Full Warranty List', '/others/warranty/list', ListIcon],
  ];
  return (
    <>
      <section className="hub">
        <h1 className="hub__title">Warranty Dashboard</h1>
        <p className="hub__sub">Track every warranty case from received to delivered. Monitor overdue items and take instant action.</p>
        <p className="row" style={{ gap: 24 }}>
          <span><b>{rows.length}</b> warranty products</span>
          <span><b>{active.length}</b> in progress</span>
          <span><b>{by('Delivered').length}</b> completed</span>
        </p>
      </section>
      <StatRow>
        <StatCard label="Received" value={by('Pending').length} icon={Inbox} tone="blue" />
        <StatCard label="Sent to Supplier" value={by('Sent').length} icon={Send} tone="violet" />
        <StatCard label="Returned" value={by('Returned').length} icon={RefreshCw} tone="navy" />
        <StatCard label="Delivered" value={by('Delivered').length} icon={CheckCircle2} tone="green" />
      </StatRow>
      <StatRow>
        <StatCard label="Overdue (30+ days)" value={old.length} note="Warranties older than 30 days and still not delivered to customer." icon={AlertTriangle} tone="orange" />
        <StatCard label="Expiring Soon" value={soon.length} note="Warranties approaching the 30-day overdue threshold." icon={Clock} tone="violet" />
        <StatCard label="In Progress" value={active.length} note="All active warranty cases that have not yet been completed." icon={Loader} tone="blue" />
      </StatRow>
      <div className="grid grid--2">
        <Card title="Quick Actions">
          <div className="stack">
            {actions.map(([text, to, Icon]) => (
              <Link key={to} className="btn btn--outline" to={to}>
                <Icon size={16} aria-hidden="true" /> {text}
              </Link>
            ))}
          </div>
        </Card>
        <Card title="Status Breakdown">
          <ul className="stack" style={{ listStyle: 'none', padding: 0 }}>
            {(['Pending', 'Sent', 'Returned', 'Delivered'] as const).map((s) => (
              <li key={s} className="row" style={{ justifyContent: 'space-between' }}>
                {wpill(s)}
                <b>{by(s).length}</b>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Latest Activity" actions={<Link to="/others/warranty/list">View All →</Link>}>
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Date</th>
              <th>Product</th>
              <th>Serial</th>
              <th>Status</th>
              <th>Customer</th>
            </tr>
          </thead>
          <tbody>
            {latest.length === 0 && (
              <tr>
                <td colSpan={6} className="table__empty">
                  No warranty case yet.
                </td>
              </tr>
            )}
            {latest.map((w) => (
              <tr key={w.id}>
                <td>{w.wid}</td>
                <td>{formatDate(w.date.slice(0, 10))}</td>
                <td>{w.item}</td>
                <td>{w.serial}</td>
                <td>{wpill(w.status)}</td>
                <td>{w.customer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}

interface Pending {
  productId: string;
  itemCode: string;
  item: string;
  serial: string;
  problem: string;
}

export function WarrantyReceivedPage() {
  const count = warranties.useRows((s) => new Set(s.rows.map((w) => w.wid)).size);
  const fresh = () => nextRef('W', count).replace(/\.1$/, '');
  const [wid, setWid] = useState(fresh);
  const [client, setClient] = useState<Client | null>(null);
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [item, setItem] = useState<Item | null>(null);
  const [serial, setSerial] = useState('');
  const [problem, setProblem] = useState('');
  const [lines, setLines] = useState<Pending[]>([]);
  const [total, setTotal] = useState<number | ''>(0);
  const [paid, setPaid] = useState<number | ''>(0);
  const [sms, setSms] = useState(false);

  const addLine = () => {
    if (!item) return toastError('Search Product is required.');
    if (!serial.trim()) return toastError('Serial No is required.');
    setLines((l) => [...l, { productId: item.id, itemCode: item.code, item: item.name, serial: serial.trim(), problem }]);
    setItem(null);
    setSerial('');
    setProblem('');
  };
  const reset = () => {
    setWid(nextRef('W', warranties.all().length === 0 ? 0 : new Set(warranties.all().map((w) => w.wid)).size).replace(/\.1$/, ''));
    setClient(null);
    setMobile('');
    setAddress('');
    setLines([]);
    setTotal(0);
    setPaid(0);
    setSms(false);
  };
  const submit = async () => {
    if (lines.length === 0) return toastError('Add at least one product.');
    if (!client && !mobile) return toastError('Customer Name and Mobile are required.');
    try {
      const rows = await receiveWarrantyBatch({
        clientCode: client?.code ?? '', customer: client?.name ?? 'Cash', mobile: client?.mobile ?? mobile, address: client?.address ?? address,
        total: n(total), paid: n(paid), sms,
        items: lines.map((l) => ({ productId: l.productId, serial: l.serial, problem: l.problem })),
      });
      toast(`Warranty ${rows[0]?.wid ?? wid} received${sms ? ' (SMS will go with the API)' : ''}.`);
      reset();
    } catch (err) {
      toastError(messageOf(err));
    }
  };

  return (
    <>
      <PageHeader title="Warranty Received" description="Record warranty products received from customers." brandTitle guide breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Warranty Received' }]} />
      <div className="stack">
        <Card>
          <div className="grid grid--2">
            <Field label="Warranty ID" required>{(id) => <TextInput id={id} readOnly value={wid} />}</Field>
            <Field label="Date" required>{(id) => <TextInput id={id} readOnly value={nowStamp()} />}</Field>
          </div>
        </Card>
        <Card>
          <div className="stack">
            <ClientPicker kind="customer" label="Search Customer" emptyText="Cash" value={client} onChange={setClient} />
            <div className="grid grid--3">
              <Field label="Customer Name" required>{(id) => <TextInput id={id} readOnly value={client?.name ?? 'Cash'} />}</Field>
              <Field label="Mobile" required>{(id) => <TextInput id={id} value={client?.mobile ?? mobile} readOnly={!!client} onChange={(e) => setMobile(e.target.value)} />}</Field>
              <Field label="Address">{(id) => <TextInput id={id} value={client?.address ?? address} readOnly={!!client} onChange={(e) => setAddress(e.target.value)} />}</Field>
            </div>
          </div>
        </Card>
        <Card>
          <div className="stack">
            <ItemPicker searchLabel="Search Product" onSelect={(i) => setItem(i)} chosen={item?.name} onUnchoose={() => setItem(null)} />
            <div className="grid grid--2">
              <Field label="Serial No" required>{(id) => <TextInput id={id} placeholder="Enter/Scan Serial Number" value={serial} onChange={(e) => setSerial(e.target.value)} />}</Field>
              <Field label="Problem">{(id) => <TextInput id={id} placeholder="Problem Description" value={problem} onChange={(e) => setProblem(e.target.value)} />}</Field>
            </div>
            <div className="row">
              <Button variant="brand-outline" small icon={<Plus size={14} />} onClick={addLine}>Add</Button>
              <Button small onClick={() => { setItem(null); setSerial(''); setProblem(''); }}>Cut</Button>
            </div>
            <div className="table-card card">
              <header className="card__head"><strong>List of items</strong></header>
              <table className="table">
                <thead>
                  <tr><th>Item Code</th><th>Item Name</th><th>Serial No</th><th>Problem</th><th aria-label="Remove" /></tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i}>
                      <td>{l.itemCode}</td><td>{l.item}</td><td>{l.serial}</td><td>{l.problem}</td>
                      <td><Button small aria-label={`Remove ${l.serial}`} onClick={() => setLines((x) => x.filter((_, k) => k !== i))}>×</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
        <Card>
          <div className="grid grid--3">
            <Field label="Total" required>{(id) => <NumberInput id={id} min={0} value={total} onChange={(e) => setTotal(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Paid" required>{(id) => <NumberInput id={id} min={0} value={paid} onChange={(e) => setPaid(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Due">{(id) => <input id={id} className="input" readOnly value={Math.max(0, n(total) - n(paid)).toFixed(2)} />}</Field>
          </div>
          <label className="check"><input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /> Send SMS to Customer</label>
        </Card>
        <StepButtons onNew={reset} extra={<Button variant="primary" icon={<Save size={16} />} onClick={() => void submit()}>Submit</Button>} />
      </div>
    </>
  );
}

interface StepProps {
  title: string;
  description: string;
  /** The cases this step works on. */
  from: Warranty['status'];
  /** Fields of the step, each as a [key, label, kind] triple of this step's own draft. */
  children: (w: Warranty, set: (patch: Partial<Warranty>) => void, draft: Partial<Warranty>) => ReactNode;
  /** The buttons: label, the status the case moves to, what else changes, and a check. */
  actions: Array<{ label: string; to: Warranty['status']; variant?: 'primary' | 'brand-outline'; patch: (draft: Partial<Warranty>) => Partial<Warranty>; check?: (draft: Partial<Warranty>) => string | null }>;
}

/** Send, Return and Deliver are one screen: pick a case in the right status, fill what happened, move it on. */
function WarrantyStep({ title, description, from, children, actions }: StepProps) {
  const rows = warranties.useRows((s) => s.rows).filter((w) => w.status === from);
  const [id, setId] = useState('');
  const [draft, setDraft] = useState<Partial<Warranty>>({});
  const w = rows.find((r) => r.id === id);
  const set = (patch: Partial<Warranty>) => setDraft((d) => ({ ...d, ...patch }));
  const reset = () => {
    setId('');
    setDraft({});
  };
  return (
    <>
      <PageHeader title={title} description={description} brandTitle guide breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: title }]} />
      <div className="stack">
        <Card>
          <div className="grid grid--3">
            <Field label="Search Warranty" required>
              {(fid) => <Select id={fid} placeholder={`Pick a case (${rows.length})`} value={id} options={rows.map((r) => ({ value: r.id, label: label(r) }))} onChange={(e) => { setId(e.target.value); setDraft({}); }} />}
            </Field>
            <Field label="Warranty ID" required>{(fid) => <TextInput id={fid} readOnly value={w?.wid ?? ''} />}</Field>
            <Field label="Customer Name">{(fid) => <TextInput id={fid} readOnly value={w?.customer ?? ''} />}</Field>
            <Field label="Mobile">{(fid) => <TextInput id={fid} readOnly value={w?.mobile ?? ''} />}</Field>
            <Field label="Product">{(fid) => <TextInput id={fid} readOnly value={w ? `${w.item} (${w.serial})` : ''} />}</Field>
            <Field label="Problem">{(fid) => <TextInput id={fid} readOnly value={w?.problem ?? ''} />}</Field>
          </div>
        </Card>
        <Card>{w ? <div className="stack">{children(w, set, draft)}</div> : <p className="muted">Pick a warranty case to continue.</p>}</Card>
        <StepButtons
          onNew={reset}
          extra={actions.map((a) => (
            <Button
              key={a.label}
              variant={a.variant ?? 'brand-outline'}
              onClick={() => {
                if (!w) return toastError('Search Warranty is required.');
                const problem = a.check?.(draft);
                if (problem) return toastError(problem);
                warranties.useRows.getState().update(w.id, { ...a.patch(draft), status: a.to });
                toast(`${w.wid}: ${a.to}.`);
                reset();
              }}
            >
              {a.label}
            </Button>
          ))}
        />
      </div>
    </>
  );
}

export const WarrantySentPage = () => (
  <WarrantyStep
    title="Sent to Supplier"
    description="Update warranty products sent to supplier."
    from="Pending"
    actions={[{ label: 'Sent To Supplier', to: 'Sent', variant: 'primary', check: (d) => (d.supplier ? null : 'Search Supplier is required.'), patch: (d) => ({ supplier: d.supplier ?? '', supplierMobile: d.supplierMobile ?? '', supplierAddress: d.supplierAddress ?? '', transport: d.transport ?? '', sentDate: d.sentDate ?? nowStamp() }) }]}
  >
    {(_w, set, d) => (
      <div className="grid grid--3">
        <Field label="Send Date" required>{(id) => <TextInput id={id} type="datetime-local" value={(d.sentDate ?? nowStamp()).replace(' ', 'T')} onChange={(e) => set({ sentDate: e.target.value.replace('T', ' ') })} />}</Field>
        <Field label="Transport Name">{(id) => <TextInput id={id} placeholder="Transport/Courier Name" value={d.transport ?? ''} onChange={(e) => set({ transport: e.target.value })} />}</Field>
        <Field label="Search Supplier" required>{(id) => <TextInput id={id} placeholder="Supplier name" value={d.supplier ?? ''} onChange={(e) => set({ supplier: e.target.value })} />}</Field>
        <Field label="Supplier Mobile">{(id) => <TextInput id={id} value={d.supplierMobile ?? ''} onChange={(e) => set({ supplierMobile: e.target.value })} />}</Field>
        <Field label="Supplier Address">{(id) => <TextInput id={id} value={d.supplierAddress ?? ''} onChange={(e) => set({ supplierAddress: e.target.value })} />}</Field>
      </div>
    )}
  </WarrantyStep>
);

export const WarrantyReturnedPage = () => (
  <WarrantyStep
    title="Returned from Supplier"
    description="Update warranty products returned from supplier."
    from="Sent"
    actions={[
      { label: 'Returned From Supplier', to: 'Returned', check: (d) => (d.returnStatus ? null : 'Return Status is required.'), patch: (d) => ({ returnDate: d.returnDate ?? nowStamp(), supplierCost: d.supplierCost ?? '', returnStatus: d.returnStatus ?? '', newSerial: d.newSerial ?? '' }) },
      { label: 'Return & Deliver', to: 'Delivered', check: (d) => (d.returnStatus ? null : 'Return Status is required.'), patch: (d) => ({ returnDate: d.returnDate ?? nowStamp(), deliveredDate: nowStamp(), supplierCost: d.supplierCost ?? '', returnStatus: d.returnStatus ?? '', newSerial: d.newSerial ?? '' }) },
    ]}
  >
    {(w, set, d) => (
      <div className="grid grid--3">
        <Field label="Return Date" required>{(id) => <TextInput id={id} type="datetime-local" value={(d.returnDate ?? nowStamp()).replace(' ', 'T')} onChange={(e) => set({ returnDate: e.target.value.replace('T', ' ') })} />}</Field>
        <Field label="Supplier Cost">{(id) => <NumberInput id={id} min={0} value={d.supplierCost ?? ''} onChange={(e) => set({ supplierCost: e.target.value === '' ? '' : Number(e.target.value) })} />}</Field>
        <Field label="Return Status">{(id) => <Select id={id} placeholder="Select Status" value={d.returnStatus ?? ''} options={['Repaired', 'Replaced', 'Not Repairable'].map((x) => ({ value: x, label: x }))} onChange={(e) => set({ returnStatus: e.target.value })} />}</Field>
        <Field label="New Serial No">{(id) => <TextInput id={id} value={d.newSerial ?? ''} onChange={(e) => set({ newSerial: e.target.value })} />}</Field>
        <Field label="Supplier Name">{(id) => <TextInput id={id} readOnly value={w.supplier} />}</Field>
        <Field label="Supplier Mobile">{(id) => <TextInput id={id} readOnly value={w.supplierMobile} />}</Field>
      </div>
    )}
  </WarrantyStep>
);

export const WarrantyDeliveredPage = () => (
  <WarrantyStep
    title="Delivered to Customer"
    description="Update warranty products delivered to customer."
    from="Returned"
    actions={[{ label: 'Save & Show', to: 'Delivered', variant: 'primary', patch: (d) => ({ deliveredDate: d.deliveredDate ?? nowStamp(), ...(d.paid !== undefined ? { paid: d.paid } : {}), ...(d.total !== undefined ? { total: d.total } : {}) }) }]}
  >
    {(w, set, d) => {
      const total = d.total ?? w.total;
      const paid = d.paid ?? w.paid;
      return (
        <div className="grid grid--4">
          <Field label="Delivery Date" required>{(id) => <TextInput id={id} type="datetime-local" value={(d.deliveredDate ?? nowStamp()).replace(' ', 'T')} onChange={(e) => set({ deliveredDate: e.target.value.replace('T', ' ') })} />}</Field>
          <Field label="Total">{(id) => <NumberInput id={id} min={0} value={total} onChange={(e) => set({ total: e.target.value === '' ? '' : Number(e.target.value) })} />}</Field>
          <Field label="Payment">{(id) => <NumberInput id={id} min={0} value={paid} onChange={(e) => set({ paid: e.target.value === '' ? '' : Number(e.target.value) })} />}</Field>
          <Field label="Due">{(id) => <input id={id} className="input" readOnly value={Math.max(0, n(total) - n(paid)).toFixed(2)} />}</Field>
        </div>
      );
    }}
  </WarrantyStep>
);

const FILTERS: Array<'All' | Warranty['status']> = ['All', 'Pending', 'Sent', 'Returned', 'Delivered'];

export function WarrantyListPage() {
  const [status, setStatus] = useState<(typeof FILTERS)[number]>('All');
  return (
    <RecordList<Warranty>
      title="Warranty List"
      description="Manage all your warranties in one place."
      breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Warranty List' }]}
      collection={warranties}
      addLabel="Add Warranty"
      addPath="/others/warranty/received"
      edit={false}
      dateOf={(w) => w.date}
      textOf={(w) => `${w.customer} ${w.serial} ${w.newSerial} ${w.item} ${w.wid} ${w.mobile}`}
      where={(w) => status === 'All' || w.status === status}
      above={
        <section className="card">
          <div className="card__body row">
            <strong>Filter by Status:</strong>
            {FILTERS.map((f) => (
              <label key={f} className="check">
                <input type="radio" name="warranty-status" checked={status === f} onChange={() => setStatus(f)} />
                {f === 'All' ? 'All' : wpill(f)}
              </label>
            ))}
          </div>
        </section>
      }
      columns={[
        { header: 'Customer Name', cell: (w) => w.customer, text: (w) => w.customer },
        { header: 'Date', cell: (w) => dateCell(w.date) },
        { header: 'Serial No', cell: (w) => mutedCell(w.serial) },
        { header: 'New Serial No', cell: (w) => mutedCell(w.newSerial) },
        { header: 'Status', cell: (w) => wpill(w.status) },
        { header: 'Item Name', cell: (w) => mutedCell(w.item) },
        { header: 'Warranty ID', cell: (w) => mutedCell(w.wid) },
        { header: 'Mobile', cell: (w) => mutedCell(w.mobile) },
        { header: 'Supplier Name', cell: (w) => mutedCell(w.supplier) },
      ]}
    />
  );
}

const inside = (d: string, r: { from: string; to: string }) => (!r.from || d.slice(0, 10) >= r.from) && (!r.to || d.slice(0, 10) <= r.to);
const wrow = (w: Warranty) => [w.wid, w.date.slice(0, 10), w.customer, w.item, w.serial, w.status, w.supplier];
const COLS = ['Warranty ID', 'Date', 'Customer', 'Item', 'Serial No', 'Status', 'Supplier'];

const WARRANTY_REPORTS: ReportDef[] = [
  { id: 'received', label: 'Date-wise Warranty Received Report', run: (r) => ({ columns: COLS, rows: warranties.all().filter((w) => inside(w.date, r)).map(wrow) }) },
  { id: 'sent', label: 'Date-wise Warranty Sent to Supplier Report', run: (r) => ({ columns: COLS, rows: warranties.all().filter((w) => w.sentDate && inside(w.sentDate, r)).map(wrow) }) },
  { id: 'returned', label: 'Date-wise Warranty Returned from Supplier Report', run: (r) => ({ columns: COLS, rows: warranties.all().filter((w) => w.returnDate && inside(w.returnDate, r)).map(wrow) }) },
  { id: 'delivered', label: 'Date-wise Warranty Delivered to Customer Report', run: (r) => ({ columns: COLS, rows: warranties.all().filter((w) => w.deliveredDate && inside(w.deliveredDate, r)).map(wrow) }) },
  {
    id: 'summary',
    label: 'Warranty Summary Report',
    run: (r) => {
      const rows = warranties.all().filter((w) => inside(w.date, r));
      return { columns: ['Status', 'Cases'], rows: (['Pending', 'Sent', 'Returned', 'Delivered'] as const).map((s) => [s, rows.filter((w) => w.status === s).length]) };
    },
  },
  {
    id: 'aging',
    label: 'Pending / Aging Warranty Report',
    run: () => ({ columns: [...COLS, 'Days'], rows: warranties.all().filter((w) => w.status !== 'Delivered').map((w) => [...wrow(w), Math.max(0, Math.round((Date.parse(isoDate()) - Date.parse(w.date.slice(0, 10))) / 86400000))]) }),
  },
  {
    id: 'supplier',
    label: 'Supplier Performance Report',
    run: (r) => {
      const rows = warranties.all().filter((w) => w.supplier && inside(w.date, r));
      return { columns: ['Supplier', 'Sent', 'Returned', 'Cost'], rows: [...new Set(rows.map((w) => w.supplier))].map((s) => [s, rows.filter((w) => w.supplier === s).length, rows.filter((w) => w.supplier === s && w.returnDate).length, rows.filter((w) => w.supplier === s).reduce((a, b) => a + n(b.supplierCost), 0)]) };
    },
  },
  {
    id: 'repair',
    label: 'Product-wise Repair Frequency Report',
    run: (r) => {
      const rows = warranties.all().filter((w) => inside(w.date, r));
      return { columns: ['Item', 'Cases'], rows: [...new Set(rows.map((w) => w.item))].map((i) => [i, rows.filter((w) => w.item === i).length]) };
    },
  },
];

export const WarrantyReportsPage = () => <ReportPicker title="Warranty Reports" description="Explore all warranty pipeline reports from here." reports={WARRANTY_REPORTS} backPath="/others/warranty" showLabel="Preview" />;
