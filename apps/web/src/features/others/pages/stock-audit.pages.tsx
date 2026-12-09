import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ItemPicker, type Item } from '@/features/items';
import { isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { ReportPicker, type ReportDef } from '@/shared/ui/report-picker';
import { toastError } from '@/shared/ui/toast';
import { stockAudits } from '../others-data';

const n = (v: unknown) => Number(v) || 0;

/** Stock Audit: count the stock by hand and compare it with the system. Each item counted is kept for the day; the stock itself is never changed. */
export function StockAuditPage() {
  const rows = stockAudits.useRows((s) => s.rows);
  const [date, setDate] = useState(isoDate());
  const [item, setItem] = useState<Item | null>(null);
  const [physical, setPhysical] = useState<number | ''>('');
  const [q, setQ] = useState('');
  const stock = item?.stock ?? 0;
  const day = rows.filter((r) => r.date === date && `${r.itemCode} ${r.itemName}`.toLowerCase().includes(q.toLowerCase()));
  const all = rows.filter((r) => r.date === date);
  const short = all.filter((r) => r.difference < 0);
  const excess = all.filter((r) => r.difference > 0);

  const add = () => {
    if (!item) return toastError('Choose an item first.');
    if (physical === '') return toastError('Physical Stock is required.');
    const line = { date, productId: item.id, itemCode: item.code, itemName: item.name, stock, physical: n(physical), difference: n(physical) - stock, entry: 'Demo', createdAt: '' };
    const there = stockAudits.all().find((r) => r.date === date && r.itemCode === item.code);
    // Counting the same item again on the same day replaces the first count.
    if (there) stockAudits.useRows.getState().update(there.id, line);
    else stockAudits.useRows.getState().add(line);
    setItem(null);
    setPhysical('');
  };

  return (
    <>
      <PageHeader title="Stock Audit" description="Count the stock by hand and compare it with the system stock. Nothing here changes your stock." brandTitle />
      <section className="card">
        <div className="card__body stack">
          <Field label="Audit Date" required>{(id) => <TextInput id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <ItemPicker onSelect={(i) => setItem(i)} chosen={item?.name} onUnchoose={() => setItem(null)} extra={<Field label="Stock">{(id) => <input id={id} className="input" readOnly value={stock} />}</Field>} />
          <div className="grid grid--3" style={{ alignItems: 'end' }}>
            <Field label="Physical Stock" required>{(id) => <NumberInput id={id} min={0} placeholder="0" value={physical} onChange={(e) => setPhysical(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            <Field label="Stock Difference">{(id) => <input id={id} className="input" readOnly value={physical === '' ? '0.00' : (n(physical) - stock).toFixed(2)} />}</Field>
            <div>
              <Button variant="brand-outline" icon={<Plus size={14} />} onClick={add}>
                Add
              </Button>
            </div>
          </div>
          <div className="card table-card">
            <header className="card__head">
              <strong>
                Audited Items <span className="badge badge--neutral">{all.length}</span>
              </strong>
              <span className="chip-row">
                <span className="pill pill--green">Matched: {all.filter((r) => r.difference === 0).length}</span>
                <span className="pill pill--red">Short: {short.reduce((a, r) => a - r.difference, 0).toFixed(2)} ({short.length} Items)</span>
                <span className="pill pill--blue">Excess: {excess.reduce((a, r) => a + r.difference, 0).toFixed(2)} ({excess.length} Items)</span>
              </span>
              <TextInput aria-label="Search in list" placeholder="Search in list..." value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
            </header>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>SL</th><th>Item ID</th><th>Item Name</th><th className="num">Stock</th><th className="num">Physical Stock</th><th className="num">Difference</th><th>Entry By</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {day.length === 0 && <tr><td colSpan={8} className="table__empty">No item audited on this date yet.</td></tr>}
                  {day.map((r, i) => (
                    <tr key={r.id}>
                      <td>{i + 1}</td><td>{r.itemCode}</td><td>{r.itemName}</td><td className="num">{r.stock}</td><td className="num">{r.physical}</td>
                      <td className="num" style={r.difference < 0 ? { color: 'var(--color-danger)' } : undefined}>{r.difference}</td><td>{r.entry}</td>
                      <td><Button small icon={<Trash2 size={14} />} aria-label={`Remove ${r.itemName}`} onClick={() => stockAudits.useRows.getState().remove(r.id)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

const REPORTS: ReportDef[] = [
  {
    id: 'date',
    label: 'Date Wise Stock Audit Report',
    run: (r) => ({
      columns: ['Date', 'Item ID', 'Item Name', 'Stock', 'Physical Stock', 'Difference', 'Entry By'],
      rows: stockAudits.all().filter((a) => (!r.from || a.date >= r.from) && (!r.to || a.date <= r.to)).sort((a, b) => a.date.localeCompare(b.date)).map((a) => [a.date, a.itemCode, a.itemName, a.stock, a.physical, a.difference, a.entry]),
    }),
  },
];
export const StockAuditReportPage = () => <ReportPicker title="Stock Audit Report Panel" description="Physical count vs system stock, date-wise." reports={REPORTS} backPath="/others/stock-audit" defaultFrom="today" />;
