import { Search } from 'lucide-react';
import { useState } from 'react';
import { cx } from '@/shared/lib/cx';
import { formatFixed } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { lineAmount, lineBilling } from '../calc';
import type { DocKind, Line } from '../types';

export type LineCol = 'itemId' | 'name' | 'unit' | 'qty' | 'damage' | 'price' | 'discount' | 'afterDis' | 'amount' | 'billingPrice' | 'billingAmount';

interface Props {
  kind: DocKind;
  lines: Line[];
  cols: LineCol[];
  selected: string;
  onSelect: (key: string) => void;
  idHeader?: string;
  priceHeader: string;
  amountHeader?: string;
}

/** "List of Items": the rows added so far. Click a row to choose it, then Cut takes it out. */
export function LinesTable({ kind, lines, cols, selected, onSelect, idHeader = 'Item ID', priceHeader, amountHeader = 'Amount' }: Props) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q ? lines.filter((l) => l.name.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)) : lines;

  const head: Record<LineCol, string> = {
    itemId: idHeader,
    name: 'Item Name',
    unit: 'Unit',
    qty: 'Qty',
    damage: 'Damage Qty',
    price: priceHeader,
    discount: 'Discount',
    afterDis: 'After Dis.',
    amount: amountHeader,
    billingPrice: 'Billing Price',
    billingAmount: 'Billing Amount',
  };
  const cell: Record<LineCol, (l: Line) => string | number> = {
    itemId: (l) => l.code,
    name: (l) => l.name,
    unit: (l) => l.unit,
    qty: (l) => l.qty,
    damage: (l) => l.damageQty,
    price: (l) => formatFixed(l.price),
    discount: (l) => formatFixed(l.discount),
    afterDis: (l) => formatFixed(l.price - l.discount),
    amount: (l) => formatFixed(lineAmount(kind, l)),
    billingPrice: (l) => formatFixed(l.billingPrice),
    billingAmount: (l) => formatFixed(lineBilling(l)),
  };
  const numeric = new Set<LineCol>(['qty', 'damage', 'price', 'discount', 'afterDis', 'amount', 'billingPrice', 'billingAmount']);

  return (
    <section className="card lines">
      <header className="lines__head">
        <h2>
          List of Items <span className="badge badge--neutral">{lines.length}</span>
        </h2>
        <div className="input-group lines__search">
          <input className="input" aria-label="Search added items" placeholder="Search added items..." value={query} onChange={(e) => setQuery(e.target.value)} />
          <Button icon={<Search size={16} />} aria-label="Search added items" />
        </div>
      </header>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>SL</th>
              {cols.map((c) => (
                <th key={c} className={cx(numeric.has(c) && 'num')}>
                  {head[c]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td className="table__empty" colSpan={cols.length + 1}>
                  No items added yet
                </td>
              </tr>
            )}
            {shown.map((l, i) => (
              <tr key={l.key} className={cx('lines__row', selected === l.key && 'lines__row--selected')} aria-selected={selected === l.key} onClick={() => onSelect(selected === l.key ? '' : l.key)}>
                <td>{lines.indexOf(l) + 1 || i + 1}</td>
                {cols.map((c) => (
                  <td key={c} className={cx(numeric.has(c) && 'num')}>
                    {cell[c](l)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
