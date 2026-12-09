import { CalendarDays, Clock, FileText, Pencil, Printer, Trash2, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { ClientPicker, type Client } from '@/features/clients';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { monthStart, nextRef, type Collection } from '@/shared/lib/local-collection';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { PageHeader } from '@/shared/ui/page-header';
import { RecordForm, Sections, type Draft } from '@/shared/ui/record-form';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { StatCard, StatRow } from '@/shared/ui/stat-card';
import { toast, toastError } from '@/shared/ui/toast';
import { banks, checkPayments, checkReceives, pendingChecks, type CheckMove, type PendingCheck } from '../bank-data';

const num = (v: number | '') => Number(v) || 0;
const sumOf = (xs: Array<{ amount: number | '' }>) => xs.reduce((a, b) => a + num(b.amount), 0);

/** Today, this month and total: the numbers on top of the check screens. */
function usage<T extends { date: string; amount: number | '' }>(rows: T[]) {
  const today = isoDate();
  const day = rows.filter((r) => r.date === today);
  const month = rows.filter((r) => r.date >= monthStart(today));
  return { day: day.length, dayAmount: sumOf(day), month: month.length, monthAmount: sumOf(month), total: rows.length };
}

export function PendingCheckEntryPage() {
  const rows = pendingChecks.useRows((s) => s.rows);
  const [editing, setEditing] = useState<PendingCheck | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [from, setFrom] = useState('');
  const [text, setText] = useState('');
  const today = isoDate();
  const u = usage(rows.map((r) => ({ date: r.date, amount: r.amount })));

  const open = (r: PendingCheck | 'new') => {
    setEditing(r);
    setDraft(r === 'new' ? { voucher: nextRef('PCE', rows.length), date: today, name: '', mobile: '', checkNo: '', issueDate: today, type: 'Receive', amount: '' } : { ...(r as unknown as Draft) });
  };
  const save = () => {
    for (const [k, label] of [['name', 'Name'], ['checkNo', 'Check No'], ['amount', 'Amount']] as const) if (draft[k] === '' || draft[k] === undefined) return toastError(`${label} is required.`);
    if (!(Number(draft.amount) > 0)) return toastError('Amount must be more than zero.');
    if (editing === 'new') pendingChecks.useRows.getState().add(draft as Omit<PendingCheck, 'id'>);
    else if (editing) pendingChecks.useRows.getState().update(editing.id, draft as Partial<PendingCheck>);
    toast(`Voucher ${String(draft.voucher)} saved.`);
    setEditing(null);
  };
  const shown = rows.filter((r) => (!from || r.date >= from) && `${r.voucher} ${r.name} ${r.amount}`.toLowerCase().includes(text.toLowerCase()));

  return (
    <>
      <PageHeader title="Pending Check Entry" description="Track checks for receive and send with client information." brandTitle guide actions={<Button variant="primary" onClick={() => open('new')}>New Voucher</Button>} />
      <StatRow>
        <StatCard label="Today" value={u.day} note={`Amount: ${formatFixed(u.dayAmount)}`} icon={CalendarDays} tone="blue" />
        <StatCard label="This Month" value={u.month} note={`Amount: ${formatFixed(u.monthAmount)}`} icon={CalendarDays} tone="green" />
        <StatCard label="Pending Total" value={u.total} note="Active vouchers" icon={Clock} tone="orange" />
        <StatCard label="Next Voucher" value={nextRef('PCE', rows.length)} note="Auto-generated" icon={FileText} tone="violet" />
      </StatRow>
      <section className="card">
        <div className="card__body row" style={{ alignItems: 'end', flexWrap: 'wrap' }}>
          <label className="field">
            <span className="field__label">From date</span>
            <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="field" style={{ flex: 1 }}>
            <span className="field__label">Search</span>
            <input className="input" placeholder="Voucher / Name / Amount" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <Button variant="outline" onClick={() => { setFrom(''); setText(''); }}>Clear</Button>
        </div>
      </section>
      <section className="card table-card">
        <header className="card__head">
          <strong>Pending Check Entries</strong> <span className="badge badge--neutral">{shown.length} rows</span>
        </header>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Voucher</th>
                <th>Date</th>
                <th>Name</th>
                <th>Mobile</th>
                <th>Check No</th>
                <th>Issue Date</th>
                <th>Type</th>
                <th className="num">Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={9} className="table__empty">
                    No data available in table
                  </td>
                </tr>
              )}
              {shown.map((r) => (
                <tr key={r.id}>
                  <td className="code">{r.voucher}</td>
                  <td>{r.date}</td>
                  <td>{r.name}</td>
                  <td>{mutedCell(r.mobile)}</td>
                  <td>{r.checkNo}</td>
                  <td>{r.issueDate}</td>
                  <td>{statusPill(r.type, r.type === 'Receive' ? 'green' : 'yellow')}</td>
                  <td className="num">{formatFixed(num(r.amount))}</td>
                  <td>
                    <span className="table-actions">
                      <Button small icon={<Pencil size={14} />} aria-label={`Edit ${r.voucher}`} onClick={() => open(r)} />
                      <Button small icon={<Trash2 size={14} />} aria-label={`Delete ${r.voucher}`} onClick={() => window.confirm('Delete this voucher?') && pendingChecks.useRows.getState().remove(r.id)} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {editing && (
        <Modal
          title={editing === 'new' ? 'New Voucher' : 'Edit Voucher'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="primary" onClick={save}>
                Save Voucher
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
                  { key: 'voucher', label: 'Voucher', kind: 'readonly' },
                  { key: 'date', label: 'Date', kind: 'date', required: true },
                  { key: 'name', label: 'Name', required: true },
                  { key: 'mobile', label: 'Mobile', kind: 'phone' },
                  { key: 'checkNo', label: 'Check No', required: true },
                  { key: 'issueDate', label: 'Issue Date', kind: 'date' },
                  { key: 'type', label: 'Type', kind: 'select', options: ['Receive', 'Send'] },
                  { key: 'amount', label: 'Amount', kind: 'number', required: true },
                ],
              },
            ]}
          />
        </Modal>
      )}
    </>
  );
}

/** Check Payment and Check Receive are the same screen, one for each way the money goes. */
function CheckMoveEntry({ title, description, direction, noun, collection, prefix, listPath, totalLabel }: { title: string; description: string; direction: 'Send' | 'Receive'; noun: string; collection: Collection<CheckMove>; prefix: string; listPath: string; totalLabel: string }) {
  const rows = collection.useRows((s) => s.rows);
  const checks = pendingChecks.useRows((s) => s.rows).filter((c) => c.type === direction);
  const bankList = banks.useRows((s) => s.rows).filter((b) => b.active);
  const [client, setClient] = useState<Client | null>(null);
  const u = usage(rows);
  const word = direction === 'Send' ? 'Payment Type' : 'Receive Type';

  const derive = (d: Draft): Draft => {
    const c = checks.find((x) => x.checkNo === d.checkNo);
    const b = bankList.find((x) => x.id === d.bankId);
    return { ...d, balance: c ? num(c.amount) : 0, bankName: d.mode === 'Bank' ? (b?.accountName ?? '') : '' };
  };

  return (
    <RecordForm<CheckMove>
      title={title}
      description={description}
      collection={collection}
      refPrefix={prefix}
      refKey="voucher"
      noun={noun}
      listPath={listPath}
      listLabel="View"
      submitLabel="Save Voucher"
      print={false}
      derive={derive}
      validate={(d) => (client || d.name ? (Number(d.amount) > 0 ? null : 'Amount must be more than zero.') : 'Search Client is required.')}
      top={
        <StatRow>
          <StatCard label="Today" value={u.day} note={`Amount: ${formatFixed(u.dayAmount)}`} icon={CalendarDays} tone="orange" />
          <StatCard label="This Month" value={u.month} note={`Amount: ${formatFixed(u.monthAmount)}`} icon={CalendarDays} tone="blue" />
          <StatCard label={totalLabel} value={u.total} note="Active vouchers" icon={TrendingUp} tone="green" />
          <StatCard label="Next Voucher" value={nextRef(prefix, rows.length)} note="Auto-generated" icon={FileText} tone="navy" />
        </StatRow>
      }
      lead={(_d, set) => (
        <ClientPicker
          kind="customer"
          required
          label="Search Client"
          value={client}
          onChange={(c) => {
            setClient(c);
            set('clientCode', c?.code ?? '');
            set('name', c?.name ?? '');
            set('address', c?.address ?? '');
            set('mobile', c?.mobile ?? '');
          }}
        />
      )}
      blank={(voucher) => ({ voucher, date: isoDate(), clientCode: '', name: '', address: '', mobile: '', checkNo: '', balance: 0, mode: 'Cash', bankId: '', bankName: '', amount: '', note: '' })}
      onSaved={() => setClient(null)}
      sections={(d) => [
        { title: 'Voucher Information', cols: 2, fields: [{ key: 'voucher', label: 'Voucher No', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date', required: true }] },
        {
          title: 'Customer Information',
          cols: 4,
          fields: [
            { key: 'clientCode', label: 'CID', kind: 'readonly' },
            { key: 'name', label: 'Name', kind: 'readonly' },
            { key: 'address', label: 'Address', kind: 'readonly' },
            { key: 'mobile', label: 'Mobile', kind: 'readonly' },
          ],
        },
        {
          title: direction === 'Send' ? 'Payment Details' : 'Receipt Details',
          cols: 4,
          fields: [
            { key: 'checkNo', label: 'Check No', kind: 'select', options: checks.map((c) => ({ value: c.checkNo, label: `${c.checkNo} - ${c.name}` })) },
            { key: 'balance', label: 'Balance', kind: 'readonly' },
            { key: 'mode', label: word, kind: 'select', required: true, options: ['Cash', 'Bank'] },
            ...(d.mode === 'Bank' ? [{ key: 'bankId', label: 'Bank A/C', kind: 'select' as const, required: true, options: bankList.map((b) => ({ value: b.id, label: b.accountName })) }] : []),
            { key: 'amount', label: 'Amount', kind: 'number', required: true },
            { key: 'note', label: 'Note', kind: 'textarea' },
          ],
        },
      ]}
    />
  );
}

export const CheckPaymentPage = () => (
  <CheckMoveEntry title="Pending Check Payment" description="Record outgoing payments against pending checks." direction="Send" noun="Voucher" collection={checkPayments} prefix="PCP" listPath="/bank/pending-check-payment-list" totalLabel="Total Payments" />
);
export const CheckReceivePage = () => (
  <CheckMoveEntry title="Pending Check Receive" description="Record incoming receipts against pending checks." direction="Receive" noun="Voucher" collection={checkReceives} prefix="PCR" listPath="/bank/pending-check-receive-list" totalLabel="Total Receives" />
);

function CheckMoveList({ title, description, addLabel, addPath, collection, totalLabel }: { title: string; description: string; addLabel: string; addPath: string; collection: Collection<CheckMove>; totalLabel: string }) {
  const rows = collection.useRows((s) => s.rows);
  const u = usage(rows);
  return (
    <RecordList<CheckMove>
      title={title}
      description={description}
      collection={collection}
      addLabel={addLabel}
      addPath={addPath}
      dateOf={(m) => m.date}
      textOf={(m) => `${m.voucher} ${m.name} ${m.amount}`}
      remove
      placeholder="Voucher / Name / Amount"
      above={
        <StatRow>
          <StatCard label="Today" value={u.day} note={`Amount: ${formatFixed(u.dayAmount)}`} icon={CalendarDays} tone="orange" />
          <StatCard label="This Month" value={u.month} note={`Amount: ${formatFixed(u.monthAmount)}`} icon={CalendarDays} tone="blue" />
          <StatCard label={totalLabel} value={u.total} note="Active vouchers" icon={TrendingUp} tone="green" />
        </StatRow>
      }
      rowActions={(m) => (
        <Button
          small
          icon={<Printer size={16} />}
          aria-label={`Print ${m.voucher}`}
          onClick={() => toast(`${m.voucher}: ${m.name}, ${formatFixed(num(m.amount))}`)}
        />
      )}
      columns={[
        { header: 'Voucher', cell: (m) => <span className="code">{m.voucher}</span> },
        { header: 'Date', cell: (m) => m.date },
        { header: 'Name', cell: (m) => m.name, text: (m) => m.name },
        { header: 'Mobile', cell: (m) => mutedCell(m.mobile) },
        { header: 'Check No', cell: (m) => m.checkNo },
        { header: 'Type', cell: (m) => statusPill(m.mode, m.mode === 'Bank' ? 'blue' : 'green') },
        { header: 'Bank A/C', cell: (m) => mutedCell(m.bankName) },
        { header: 'Amount', numeric: true, cell: (m) => formatFixed(num(m.amount)) },
      ]}
    />
  );
}
export const CheckPaymentListPage = () => <CheckMoveList title="Pending Check Payment List" description="All outgoing payments against pending checks." addLabel="Add Payment" addPath="/bank/pending-check-payment" collection={checkPayments} totalLabel="Total Payments" />;
export const CheckReceiveListPage = () => <CheckMoveList title="Pending Check Receive List" description="All incoming receipts against pending checks." addLabel="Add Receive" addPath="/bank/pending-check-receive" collection={checkReceives} totalLabel="Total Receives" />;
