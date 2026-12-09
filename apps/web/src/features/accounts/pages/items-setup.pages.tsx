import { Play } from 'lucide-react';
import { useState } from 'react';
import { formatDate, isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Field, TextInput } from '@/shared/ui/field';
import { RecordForm } from '@/shared/ui/record-form';
import { toast } from '@/shared/ui/toast';
import { accountItems, expenses, REMIND_DAYS, type AccountItem } from '../accounts-data';

/** "Expense & Income Item Entry": the heads a voucher picks from. The two menu entries open it on Income or on Expense. */
export function ItemsSetupPage({ kind }: { kind: 'Income' | 'Expense' }) {
  const rows = accountItems.useRows((s) => s.rows);
  const [q, setQ] = useState('');
  const groups = [...new Set(rows.map((r) => r.group).filter(Boolean))];
  const shown = rows.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <RecordForm<AccountItem>
      key={kind}
      title="Expense & Income Item Entry"
      description="Create and manage expense & income items"
      brandTitle={false}
      collection={accountItems}
      refKey="name"
      noun="Item"
      listPath={kind === 'Income' ? '/accounts/view-income' : '/accounts/view-expense'}
      listLabel={kind === 'Income' ? 'View Income' : 'View Expense'}
      print={false}
      submitLabel="Save"
      blank={() => ({ itemId: Math.max(0, ...accountItems.all().map((i) => i.itemId)) + 1, name: '', type: kind, group: '', opening: '', amount: '', remindDays: '', active: true, auto: false })}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'name', label: 'Item Name', required: true, placeholder: 'e.g. Office Rent.' },
            { key: 'type', label: 'Item Type', kind: 'select', options: ['Income', 'Expense'] },
            { key: 'group', label: 'Group', placeholder: '— Select or type new —', hint: groups.length ? `Used: ${groups.join(', ')}` : undefined },
            { key: 'opening', label: 'Opening Balance', kind: 'number', placeholder: '0.00' },
            { key: 'amount', label: 'Amount', kind: 'number', placeholder: '0.00' },
            { key: 'remindDays', label: 'Remind Date (days)', kind: 'select', options: REMIND_DAYS },
            { key: 'active', label: 'Active', kind: 'check' },
            { key: 'auto', label: 'Auto Settings', kind: 'check' },
          ],
        },
      ]}
    >
      {() => (
        <div className="stack">
          <h3 className="record__section">Item List</h3>
          <Field label="Search Item">{(id) => <TextInput id={id} placeholder="Type item name to search..." value={q} onChange={(e) => setQ(e.target.value)} />}</Field>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>ID</th><th>Item Name</th><th>Type</th><th>Group</th><th className="num">Amount</th><th className="num">Opening Balance</th><th>Remind Date</th><th>Auto</th><th>Status</th><th aria-label="Delete" /></tr>
              </thead>
              <tbody>
                {shown.length === 0 && <tr><td colSpan={10} className="table__empty">No item yet.</td></tr>}
                {shown.map((r) => (
                  <tr key={r.id}>
                    <td>{r.itemId}</td><td>{r.name}</td><td>{r.type}</td><td>{r.group}</td><td className="num">{r.amount}</td><td className="num">{r.opening}</td><td>{r.remindDays}</td><td>{r.auto ? 'Yes' : 'No'}</td><td>{r.active ? 'Active' : 'Inactive'}</td>
                    <td><Button small aria-label={`Delete ${r.name}`} onClick={() => window.confirm('Delete this item?') && accountItems.useRows.getState().remove(r.id)}>×</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </RecordForm>
  );
}
export const IncomeItemsSetupPage = () => <ItemsSetupPage kind="Income" />;
export const ExpenseItemsSetupPage = () => <ItemsSetupPage kind="Expense" />;

/** Makes the month's expense for every active head ticked "Auto Settings". Running a month twice makes nothing new. */
export function ExpenseAutoSettingsPage() {
  const [date, setDate] = useState(isoDate());
  const run = () => {
    const month = date.slice(0, 7);
    const heads = accountItems.all().filter((i) => i.type === 'Expense' && i.active && i.auto);
    const there = new Set(expenses.all().filter((e) => e.date.startsWith(month)).flatMap((e) => e.lines.map((l) => String(l.name))));
    const fresh = heads.filter((h) => !there.has(h.name));
    fresh.forEach((h, i) =>
      expenses.useRows.getState().add({ invoice: `E-${month.replace('-', '')}.A${expenses.all().length + i + 1}`, date, invoiceType: 'Official Expense', payType: 'Cash', bankName: '', note: 'Auto Settings', cash: '', total: Number(h.amount) || 0, itemNames: h.name, lines: [{ name: h.name, qty: 1, price: Number(h.amount) || 0, amount: Number(h.amount) || 0 }], entry: 'Auto' }),
    );
    toast(`Expense items: ${heads.length} | ${formatDate(date)}: ${fresh.length} new, ${heads.length - fresh.length} already there.`);
  };
  return (
    <Card title="Expense Auto Settings (Manual)" bodyClassName="stack">
      <p className="muted">
        মাসের ২৫–২৭ তারিখে লগইন করলে Expense Auto Settings স্বয়ংক্রিয়ভাবে তৈরি হয় (Auto Settings টিক করা Expense আইটেমগুলোর জন্য)। কোনো কারণে না হলে, এখান থেকে যেকোনো তারিখ বেছে নিয়ে ম্যানুয়ালি চালাতে পারেন। একই মাসের জন্য আবার চালালে ডুপ্লিকেট হবে না।
      </p>
      <Field label="তারিখ (Date)">{(id) => <TextInput id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
      <div>
        <Button variant="success" icon={<Play size={16} />} onClick={run}>
          Run Auto Settings Now
        </Button>
      </div>
    </Card>
  );
}
