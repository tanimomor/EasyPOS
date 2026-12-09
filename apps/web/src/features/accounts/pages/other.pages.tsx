import { useState } from 'react';
import { ClientPicker, type Client } from '@/features/clients';
import { ItemPicker, type Item } from '@/features/items';
import { employees } from '@/features/employee';
import { formatFixed, isoDate } from '@/shared/lib/format';
import type { Collection } from '@/shared/lib/local-collection';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { AddCut, LinesForm } from '@/shared/ui/lines-form';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { mutedCell, printLines, RecordList } from '@/shared/ui/record-list';
import { toastError } from '@/shared/ui/toast';
import { cashAdjustments, cashTransfers, itemWiseExpenses, itemWiseIncomes, otherBills, PAY_TYPES, type CashAdjustment, type CashTransfer, type ItemWise, type OtherBill } from '../accounts-data';

const n = (v: unknown) => Number(v) || 0;

/** Item Wise Income and Item Wise Expense: a client, an item, the money, and whether it counts in profit. */
function ItemWiseEntry({ kind, collection, listPath }: { kind: 'Income' | 'Expense'; collection: Collection<ItemWise>; listPath: string }) {
  const [client, setClient] = useState<Client | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  return (
    <RecordForm<ItemWise>
      title={`Item Wise ${kind} Entry`}
      description={`Add item wisa ${kind.toLowerCase()} details here.`}
      collection={collection}
      refPrefix={kind === 'Income' ? 'I-IN' : 'I-EX'}
      refKey="invoice"
      noun={kind}
      listPath={listPath}
      print={false}
      blank={(invoice) => ({ invoice, date: isoDate(), clientCode: '', clientName: '', address: '', mobile: '', itemCode: '', itemName: '', mode: 'Cash', amount: '', discount: '', profit: false, remarks: '', entry: 'Demo' })}
      onSaved={() => {
        setClient(null);
        setItem(null);
      }}
      lead={(_d, set) => (
        <div className="stack">
          <ClientPicker kind="customer" label="Search Client" value={client} onChange={(c) => { setClient(c); set('clientCode', c?.code ?? ''); set('clientName', c?.name ?? ''); set('address', c?.address ?? ''); set('mobile', c?.mobile ?? ''); }} />
          <ItemPicker searchLabel="Search Item" onSelect={(i) => { setItem(i); set('itemCode', i.code); set('itemName', i.name); }} chosen={item?.name} onUnchoose={() => setItem(null)} />
        </div>
      )}
      validate={(d) => (d.clientName ? (n(d.amount) > 0 ? null : `${kind === 'Income' ? 'Receive' : 'Payment'} Amount must be more than zero.`) : 'Search Client is required.')}
      sections={[
        { cols: 2, fields: [{ key: 'invoice', label: 'Invoice Number', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date' }] },
        { cols: 4, fields: [{ key: 'clientCode', label: 'Client ID', kind: 'readonly' }, { key: 'clientName', label: 'Client Name', kind: 'readonly' }, { key: 'address', label: 'Address', kind: 'readonly' }, { key: 'mobile', label: 'Mobile', kind: 'readonly' }] },
        { cols: 2, fields: [{ key: 'itemCode', label: 'Item Code', kind: 'readonly' }, { key: 'itemName', label: 'Item Name', kind: 'readonly' }] },
        { cols: 3, fields: [{ key: 'mode', label: 'Transaction Mode', kind: 'select', options: PAY_TYPES }, { key: 'amount', label: kind === 'Income' ? 'Receive Amount' : 'Payment Amount', kind: 'number' }, { key: 'discount', label: 'Discount Amount', kind: 'number' }, { key: 'profit', label: 'Is Effect Of Profit', kind: 'check' }, { key: 'remarks', label: 'Remarks' }] },
      ]}
    />
  );
}
export const ItemWiseIncomePage = () => <ItemWiseEntry kind="Income" collection={itemWiseIncomes} listPath="/accounts/view-item-wise-income" />;
export const ItemWiseExpensePage = () => <ItemWiseEntry kind="Expense" collection={itemWiseExpenses} listPath="/accounts/view-item-wise-expense" />;

function ItemWiseList({ kind, collection, addPath }: { kind: 'Income' | 'Expense'; collection: Collection<ItemWise>; addPath: string }) {
  return (
    <RecordList<ItemWise>
      title={`Item Wise ${kind} List`}
      description={`Manage all item-wise ${kind} entries here.`}
      collection={collection}
      addLabel={`Add New ${kind}`}
      addPath={addPath}
      remove
      dateOf={(r) => r.date}
      textOf={(r) => `${r.clientName} ${r.invoice} ${r.itemName}`}
      columns={[
        { header: 'Client Name', cell: (r) => r.clientName, text: (r) => r.clientName },
        { header: 'Invoice No', cell: (r) => mutedCell(r.invoice) },
        { header: 'Date', cell: (r) => mutedCell(r.date) },
        { header: 'Client ID', cell: (r) => mutedCell(r.clientCode) },
        { header: 'Amount', numeric: true, cell: (r) => formatFixed(n(r.amount)) },
        { header: 'Discount', numeric: true, cell: (r) => formatFixed(n(r.discount)) },
        { header: 'Entry By', cell: (r) => mutedCell(r.entry) },
      ]}
    />
  );
}
export const ItemWiseIncomeListPage = () => <ItemWiseList kind="Income" collection={itemWiseIncomes} addPath="/accounts/add-item-wise-income" />;
export const ItemWiseExpenseListPage = () => <ItemWiseList kind="Expense" collection={itemWiseExpenses} addPath="/accounts/add-item-wise-expense" />;

export function OtherBillPage() {
  const [name, setName] = useState('');
  const [qty, setQty] = useState<number | ''>('');
  const [price, setPrice] = useState<number | ''>('');
  const clear = () => {
    setName('');
    setQty('');
    setPrice('');
  };
  return (
    <LinesForm<OtherBill>
      title="Others Bill"
      description="Add all others bill here."
      collection={otherBills}
      refPrefix="OB"
      noun="Bill"
      listPath="/accounts/view-other-bills"
      totals="pay"
      priceKey="price"
      blank={(invoice) => ({ invoice, date: isoDate(), name: '', address: '', mobile: '', remarks: '', cash: '', entry: 'Demo' })}
      header={[{ cols: 3, fields: [{ key: 'invoice', label: 'Invoice Number', kind: 'readonly', required: true }, { key: 'date', label: 'Date', kind: 'date' }, { key: 'name', label: 'Name' }, { key: 'address', label: 'Address' }, { key: 'mobile', label: 'Mobile', kind: 'phone' }] }]}
      entry={(add, d) => (
        <div className="stack">
          <div className="grid grid--4">
            <Field label="Item Name">{(id) => <TextInput id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <Field label="Qty">{(id) => <NumberInput id={id} min={0} value={qty} onChange={(e) => setQty(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Price">{(id) => <NumberInput id={id} min={0} value={price} onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Amount">{(id) => <input id={id} className="input" readOnly value={n(qty) * n(price)} />}</Field>
          </div>
          <AddCut
            onAdd={() => {
              if (!name.trim()) return toastError('Item Name is required.');
              if (!(n(qty) > 0)) return toastError('Qty must be more than zero.');
              add({ invoice: String(d.invoice), name: name.trim(), qty: n(qty), price: n(price), amount: n(qty) * n(price) });
              clear();
            }}
            onCut={clear}
          />
        </div>
      )}
      columns={[
        { key: 'invoice', label: 'Invoice No.' },
        { key: 'name', label: 'Name' },
        { key: 'qty', label: 'Qty', numeric: true },
        { key: 'price', label: 'Price', numeric: true },
        { key: 'amount', label: 'Amount', numeric: true },
      ]}
      footer={[{ cols: 1, fields: [{ key: 'remarks', label: 'Remarks' }] }]}
    />
  );
}

export function OtherBillListPage() {
  return (
    <RecordList<OtherBill>
      title="Others Bill List"
      description="Manage others billing records."
      collection={otherBills}
      addLabel="Add Others Bill"
      addPath="/accounts/add-other-bill"
      dateOf={(b) => b.date}
      textOf={(b) => `${b.name} ${b.invoice} ${b.mobile}`}
      printRow={(b) => printLines(b.invoice, [['Name', b.name], ['Total', formatFixed(b.total)], ['Payment', formatFixed(n(b.cash))], ['Due', formatFixed(b.due)]])}
      columns={[
        { header: 'Name', cell: (b) => b.name, text: (b) => b.name },
        { header: 'Date', cell: (b) => mutedCell(b.date) },
        { header: 'Invoice No', cell: (b) => mutedCell(b.invoice) },
        { header: 'Mobile', cell: (b) => mutedCell(b.mobile) },
        { header: 'Payment', numeric: true, cell: (b) => formatFixed(n(b.cash)) },
        { header: 'Due', numeric: true, cell: (b) => formatFixed(b.due) },
        { header: 'Total Amount', numeric: true, cell: (b) => formatFixed(b.total) },
        { header: 'Entry', cell: (b) => mutedCell(b.entry) },
      ]}
    />
  );
}

/** What a branch's cash box holds: its cash vouchers and transfers, as far as this screen can tell. Without branches yet, one branch. */
export function CashTransferPage() {
  const moves = cashTransfers.useRows((s) => s.rows);
  const balance = (b: string) => (b ? moves.filter((m) => m.toBranch === b).reduce((a, m) => a + n(m.amount), 0) - moves.filter((m) => m.fromBranch === b).reduce((a, m) => a + n(m.amount), 0) : 0);
  return (
    <RecordForm<CashTransfer>
      title="Cash Transfer"
      description="Transfer cash one branch to another"
      collection={cashTransfers}
      refPrefix="CT"
      refKey="invoice"
      noun="Transfer"
      listPath="/accounts/view-transfer"
      blank={(invoice) => ({ invoice, date: isoDate(), fromBranch: '', toBranch: '', amount: '', entry: 'Demo' })}
      validate={(d) => (d.fromBranch === d.toBranch ? 'From Branch and To Branch must be different.' : n(d.amount) > 0 ? null : 'Transfer Amount must be more than zero.')}
      sections={(d) => [
        {
          cols: 2,
          fields: [
            { key: 'invoice', label: 'Invoice Number', kind: 'readonly', required: true },
            { key: 'date', label: 'Date', kind: 'date', required: true },
            { key: 'fromBranch', label: 'From Branch', required: true, hint: `Balance : ${formatFixed(balance(String(d.fromBranch)))}` },
            { key: 'toBranch', label: 'To Branch', required: true, hint: `Balance : ${formatFixed(balance(String(d.toBranch)))}` },
            { key: 'amount', label: 'Transfer Amount', kind: 'number' },
          ],
        },
      ]}
    />
  );
}

export function CashTransferListPage() {
  return (
    <RecordList<CashTransfer>
      title="Cash Transfer List"
      description="Manage all your Cash Transfer entries and transactions here."
      collection={cashTransfers}
      addLabel="New Transfer"
      addPath="/accounts/add-transfer"
      remove
      dateOf={(t) => t.date}
      textOf={(t) => `${t.fromBranch} ${t.toBranch} ${t.invoice}`}
      columns={[
        { header: 'From Branch', cell: (t) => t.fromBranch, text: (t) => t.fromBranch },
        { header: 'To Branch', cell: (t) => t.toBranch },
        { header: 'Invoice', cell: (t) => mutedCell(t.invoice) },
        { header: 'Date', cell: (t) => mutedCell(t.date) },
        { header: 'Transfer Amount', numeric: true, cell: (t) => formatFixed(n(t.amount)) },
        { header: 'Entry', cell: (t) => mutedCell(t.entry) },
      ]}
    />
  );
}

export function CashAdjustmentPage() {
  const rows = cashAdjustments.useRows((s) => s.rows);
  const people = employees.useRows((s) => s.rows);
  return (
    <RecordForm<CashAdjustment>
      title="Cash Adjustment Entry"
      description="Cash Adjustment in Software"
      brandTitle={false}
      collection={cashAdjustments}
      refPrefix="CA"
      refKey="invoice"
      noun="Adjustment"
      listPath="/accounts/cash-adjustment"
      listLabel="View"
      print={false}
      newButton={false}
      blank={(invoice) => ({ invoice, date: isoDate(), short: '', excess: '', employeeId: '', employeeName: '', branchId: 'SH-BR23101H', branchName: 'Sorol Hisab' })}
      derive={(d: Draft) => ({ ...d, employeeName: people.find((p) => p.id === d.employeeId)?.name ?? '' })}
      validate={(d) => (n(d.short) > 0 || n(d.excess) > 0 ? null : 'Give a Cash Short Amount or a Cash Excess Amount.')}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'invoice', label: 'Invoice Number', kind: 'readonly' },
            { key: 'date', label: 'Date', kind: 'date' },
            { key: 'short', label: 'Cash Short Amount', kind: 'number' },
            { key: 'excess', label: 'Cash Excess Amount', kind: 'number' },
            { key: 'employeeId', label: 'Employee Search', kind: 'select', options: people.map((p) => ({ value: p.id, label: `${p.ref} - ${p.name}` })) },
            { key: 'employeeName', label: 'Employee Name', kind: 'readonly' },
            { key: 'branchId', label: 'Branch ID', kind: 'readonly' },
            { key: 'branchName', label: 'Branch Name', kind: 'readonly' },
          ],
        },
      ]}
    >
      {() => (
        <table className="table">
          <thead><tr><th>#</th><th>Invoice No</th><th>Employee ID</th><th>Name</th><th className="num">Cash Short</th><th className="num">Cash Over</th><th aria-label="Delete" /></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="table__empty">No adjustment yet.</td></tr>}
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td>{i + 1}</td><td>{r.invoice}</td><td>{r.employeeId.slice(0, 8)}</td><td>{r.employeeName}</td><td className="num">{n(r.short)}</td><td className="num">{n(r.excess)}</td>
                <td><button type="button" className="btn btn--outline btn--sm" aria-label={`Delete ${r.invoice}`} onClick={() => window.confirm('Delete this adjustment?') && cashAdjustments.useRows.getState().remove(r.id)}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </RecordForm>
  );
}
