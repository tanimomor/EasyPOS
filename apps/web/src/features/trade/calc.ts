import type { DocKind, Line } from './types';

export const round2 = (n: number) => Math.round(n * 100) / 100;

const isReturn = (kind: DocKind) => kind === 'purchase-return' || kind === 'sales-return';

/** What one row is worth. A return counts the damaged pieces too, because they leave as well. */
export const lineAmount = (kind: DocKind, l: Pick<Line, 'qty' | 'damageQty' | 'price' | 'discount'>) =>
  round2((isReturn(kind) ? l.qty + l.damageQty : l.qty) * (l.price - l.discount));

export const lineBilling = (l: Pick<Line, 'qty' | 'billingPrice'>) => round2(l.qty * l.billingPrice);

export const sum = (xs: number[]) => round2(xs.reduce((a, b) => a + b, 0));

export interface Charges {
  transport: number;
  others: number;
  discount: number;
  cash: number;
}

export function totalsOf(kind: DocKind, lines: Line[], c: Charges) {
  const total = sum(lines.map((l) => lineAmount(kind, l)));
  const billingTotal = sum(lines.map(lineBilling));
  const net = Math.max(0, round2(total + c.transport + c.others - c.discount));
  const due = Math.max(0, round2(net - c.cash));
  return {
    total,
    billingTotal,
    net,
    due,
    items: lines.length,
    qty: sum(lines.map((l) => l.qty)),
    damage: sum(lines.map((l) => l.damageQty)),
  };
}

/** The percent that an amount is of a total, and the amount a percent is of it. */
export const pctOf = (amount: number, total: number) => (total > 0 ? round2((amount / total) * 100) : 0);
export const amountOf = (pct: number, total: number) => round2((total * pct) / 100);
