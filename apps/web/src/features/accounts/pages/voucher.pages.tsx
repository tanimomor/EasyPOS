import { useState } from 'react';
import { formatFixed, isoDate } from '@/shared/lib/format';
import type { Collection } from '@/shared/lib/local-collection';
import { Button } from '@/shared/ui/button';
import { Field, NumberInput, Select } from '@/shared/ui/field';
import { AddCut, LinesForm } from '@/shared/ui/lines-form';
import { mutedCell, printLines, RecordList } from '@/shared/ui/record-list';
import { toastError } from '@/shared/ui/toast';
import { useNavigate } from 'react-router-dom';
import { accountItems, EXPENSE_TYPES, expenses, incomes, PAY_TYPES, type Voucher } from '../accounts-data';

const n = (v: unknown) => Number(v) || 0;
const namesOf = (v: Voucher) => v.lines.map((l) => String(l.name)).join(', ');

/** Income Entry and Expense Entry: pick a head, give an amount, Add; the total and the payment type are below. */
function VoucherEntry({ kind, collection, listPath }: { kind: 'Income' | 'Expense'; collection: Collection<Voucher>; listPath: string }) {
  const navigate = useNavigate();
  const heads = accountItems.useRows((s) => s.rows).filter((i) => i.type === kind && i.active);
  const [itemId, setItemId] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const pick = (id: string) => {
    setItemId(id);
    const h = heads.find((x) => x.id === id);
    if (h && n(h.amount) > 0) setAmount(n(h.amount));
  };
  const clear = () => {
    setItemId('');
    setAmount('');
  };
  return (
    <LinesForm<Voucher>
      title={`${kind} Entry`}
      description={`${kind} Entry in Software`}
      collection={collection}
      refPrefix={kind === 'Income' ? 'IN' : 'E'}
      noun={kind}
      listPath={listPath}
      totals="total"
      priceKey="price"
      blank={(invoice) => ({ invoice, date: isoDate(), invoiceType: kind === 'Expense' ? 'Official Expense' : kind, payType: 'Cash', bankName: '', note: '', cash: '', entry: 'Demo' })}
      derive={(d) => ({ ...d })}
      header={[{ cols: 3, fields: kind === 'Expense' ? [{ key: 'invoice', label: 'Invoice No', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date' }, { key: 'invoiceType', label: 'Invoice Type', kind: 'select', options: EXPENSE_TYPES }] : [{ key: 'invoice', label: 'Invoice No', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date' }] }]}
      entry={(add) => (
        <div className="stack">
          <div className="row">
            <strong>Add Items</strong>
            <Button small variant="success" onClick={() => navigate(kind === 'Income' ? '/accounts/income-items-setup' : '/accounts/expense-items-setup')}>
              + New
            </Button>
          </div>
          <div className="grid grid--2">
            <Field label="Search Items">{(id) => <Select id={id} placeholder="Select" value={itemId} options={heads.map((h) => ({ value: h.id, label: h.name }))} onChange={(e) => pick(e.target.value)} />}</Field>
            <Field label="Amount">{(id) => <NumberInput id={id} min={0} placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
          </div>
          <AddCut
            onAdd={() => {
              const h = heads.find((x) => x.id === itemId);
              if (!h) return toastError('Search Items is required.');
              if (!(n(amount) > 0)) return toastError('Amount must be more than zero.');
              add({ name: h.name, qty: 1, price: n(amount), amount: n(amount) });
              clear();
            }}
            onCut={clear}
          />
        </div>
      )}
      columns={[
        { key: 'name', label: 'Particular Name' },
        { key: 'amount', label: 'Amount', numeric: true },
      ]}
      footer={[{ cols: 2, fields: [{ key: 'note', label: 'Note' }, { key: 'payType', label: 'Payment Type', kind: 'select', options: PAY_TYPES }] }]}
    />
  );
}

export const IncomeEntryPage = () => <VoucherEntry kind="Income" collection={incomes} listPath="/accounts/view-income" />;
export const ExpenseEntryPage = () => <VoucherEntry kind="Expense" collection={expenses} listPath="/accounts/view-expense" />;

function VoucherList({ kind, collection, addPath }: { kind: 'Income' | 'Expense'; collection: Collection<Voucher>; addPath: string }) {
  return (
    <RecordList<Voucher>
      title={`${kind} List`}
      description={`Manage your ${kind} Invoice`}
      collection={collection}
      addLabel={`Add ${kind}`}
      addPath={addPath}
      remove
      dateOf={(v) => v.date}
      textOf={(v) => `${v.invoice} ${namesOf(v)} ${v.invoiceType} ${v.payType}`}
      printRow={(v) => printLines(v.invoice, [['Date', v.date], ['Items', namesOf(v)], ['Amount', formatFixed(v.total)], ['Pay type', v.payType]])}
      columns={[
        { header: 'Invoice No', cell: (v) => <span className="code">{v.invoice}</span>, text: (v) => v.invoice },
        { header: 'Date', cell: (v) => mutedCell(v.date) },
        kind === 'Income' ? { header: 'Invoice Type', cell: (v) => mutedCell(v.invoiceType) } : { header: 'Exp Items Name', cell: (v) => mutedCell(namesOf(v)) },
        { header: 'Amount', numeric: true, cell: (v) => formatFixed(v.total) },
        { header: 'Pay Type', cell: (v) => mutedCell(v.payType) },
        { header: 'Bank Name', cell: (v) => mutedCell(v.bankName) },
        { header: 'Entry', cell: (v) => mutedCell(v.entry) },
      ]}
    />
  );
}
export const IncomeListPage = () => <VoucherList kind="Income" collection={incomes} addPath="/accounts/add-income" />;
export const ExpenseListPage = () => <VoucherList kind="Expense" collection={expenses} addPath="/accounts/add-expense" />;
