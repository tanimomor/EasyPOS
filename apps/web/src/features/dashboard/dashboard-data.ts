import { isoDate } from '@/shared/lib/format';
import { lineAmount, round2, sum, type Doc } from '@/features/trade';

/** Everything the Dashboard shows is worked out here from the saved documents, items and clients. Nothing is typed in. */

export const RANGES = ['1D', '1W', '1M', '3M', '1Y'] as const;
export type Range = (typeof RANGES)[number];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH_NAMES = MONTHS;

const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};
export const shiftDay = (iso: string, days: number) => {
  const d = parse(iso);
  d.setDate(d.getDate() + days);
  return isoDate(d);
};
const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);

export const isSale = (d: Doc) => d.kind === 'sale' && d.status !== 'Hold';
export const label = (iso: string) => `${iso.slice(8, 10)} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
/** "05 Dec 2026" */
export const longDate = (iso: string) => `${label(iso)} ${iso.slice(0, 4)}`;

export interface Series {
  labels: string[];
  sales: number[];
  purchase: number[];
}

/** Sales and purchases for the range: by hour for 1D, by day for 1W and 1M, by week for 3M, by month for 1Y. */
export function rangeSeries(docs: Doc[], range: Range, today = isoDate()): Series {
  const sales = docs.filter(isSale);
  const purchases = docs.filter((d) => d.kind === 'purchase');
  const bucket = (n: number, index: (d: Doc) => number, labelOf: (i: number) => string): Series => {
    const s = Array<number>(n).fill(0);
    const p = Array<number>(n).fill(0);
    for (const d of sales) {
      const i = index(d);
      if (i >= 0 && i < n) s[i]! += d.net;
    }
    for (const d of purchases) {
      const i = index(d);
      if (i >= 0 && i < n) p[i]! += d.net;
    }
    return { labels: Array.from({ length: n }, (_, i) => labelOf(i)), sales: s.map(round2), purchase: p.map(round2) };
  };
  if (range === '1D') return bucket(24, (d) => (d.date === today ? Number(d.time.slice(0, 2)) : -1), (i) => `${String(i).padStart(2, '0')}:00`);
  if (range === '1W') return bucket(7, (d) => 6 - daysBetween(d.date, today), (i) => label(shiftDay(today, i - 6)));
  if (range === '1M') return bucket(30, (d) => 29 - daysBetween(d.date, today), (i) => label(shiftDay(today, i - 29)));
  if (range === '3M') return bucket(13, (d) => 12 - Math.floor(daysBetween(d.date, today) / 7), (i) => label(shiftDay(today, (i - 12) * 7)));
  const thisMonth = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  return bucket(12, (d) => 11 - (thisMonth - (Number(d.date.slice(0, 4)) * 12 + Number(d.date.slice(5, 7)) - 1)), (i) => MONTHS[(((thisMonth - 11 + i) % 12) + 12) % 12]!);
}

export const total = (xs: number[]) => sum(xs);

export type Period = 'Today' | 'Weekly' | 'Monthly' | 'This month' | 'This year' | 'All time';
export const inPeriod = (date: string, period: Period, today = isoDate()) => {
  switch (period) {
    case 'Today':
      return date === today;
    case 'Weekly':
      return date > shiftDay(today, -7) && date <= today;
    case 'Monthly':
    case 'This month':
      return date.slice(0, 7) === today.slice(0, 7);
    case 'This year':
      return date.slice(0, 4) === today.slice(0, 4);
    default:
      return true;
  }
};

export interface TopProduct {
  itemId: string;
  name: string;
  price: number;
  qty: number;
  amount: number;
}
/** The items that sold the most pieces, with the money they brought in. */
export function topSelling(docs: Doc[], limit = 5): TopProduct[] {
  const map = new Map<string, TopProduct>();
  for (const d of docs.filter(isSale)) {
    for (const l of d.lines) {
      const cur = map.get(l.itemId) ?? { itemId: l.itemId, name: l.name, price: l.price, qty: 0, amount: 0 };
      cur.qty += l.qty;
      cur.amount = round2(cur.amount + lineAmount('sale', l));
      map.set(l.itemId, cur);
    }
  }
  return [...map.values()].filter((p) => p.qty > 0).sort((a, b) => b.qty - a.qty).slice(0, limit);
}

export interface SoldLine {
  key: string;
  name: string;
  qty: number;
  price: number;
  amount: number;
}
/** The newest sold rows. */
export function recentSaleLines(docs: Doc[], order: 'Latest' | 'Highest amount', limit = 5): SoldLine[] {
  const rows = docs
    .filter(isSale)
    .flatMap((d) => d.lines.map((l) => ({ key: `${d.id}-${l.key}`, name: l.name, qty: l.qty, price: l.price - l.discount, amount: lineAmount('sale', l), at: `${d.date} ${d.time}` })));
  rows.sort((a, b) => (order === 'Latest' ? (a.at < b.at ? 1 : -1) : b.amount - a.amount));
  return rows.slice(0, limit);
}

/** Revenue (sales) and expense (purchases) for each month of a year. */
export function monthly(docs: Doc[], year: string) {
  const revenue = Array<number>(12).fill(0);
  const expense = Array<number>(12).fill(0);
  for (const d of docs) {
    if (d.date.slice(0, 4) !== year) continue;
    const m = Number(d.date.slice(5, 7)) - 1;
    if (isSale(d)) revenue[m]! += d.net;
    if (d.kind === 'purchase') expense[m]! += d.net;
  }
  return { revenue: revenue.map(round2), expense: expense.map(round2) };
}

/** How much more (or less) than before, in percent; null when there was nothing before to compare with. */
export const change = (now: number, before: number) => (before > 0 ? round2(((now - before) / before) * 100) : null);

export interface PartyRow {
  name: string;
  place: string;
  invoices: number;
  amount: number;
}
export function topCustomers(docs: Doc[], places: Map<string, string>, period: Period, today = isoDate(), limit = 4): PartyRow[] {
  const map = new Map<string, PartyRow>();
  for (const d of docs.filter((x) => isSale(x) && inPeriod(x.date, period, today))) {
    const cur = map.get(d.clientName) ?? { name: d.clientName, place: places.get(d.clientId) || 'Unknown', invoices: 0, amount: 0 };
    cur.invoices += 1;
    cur.amount = round2(cur.amount + d.net);
    map.set(d.clientName, cur);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount).slice(0, limit);
}

export function categorySales(docs: Doc[], categoryOf: (itemId: string) => string, period: Period, today = isoDate()) {
  const map = new Map<string, number>();
  for (const d of docs.filter((x) => isSale(x) && inPeriod(x.date, period, today))) {
    for (const l of d.lines) {
      const c = categoryOf(l.itemId);
      if (c) map.set(c, (map.get(c) ?? 0) + l.qty);
    }
  }
  return [...map.entries()].map(([name, count]) => ({ name, count })).filter((c) => c.count > 0).sort((a, b) => b.count - a.count);
}

/** Sales and returns in a period, and how each changed from the period before. */
export function customersOverview(docs: Doc[], period: 'Today' | 'Weekly' | 'Monthly', today = isoDate()) {
  const span = period === 'Today' ? 1 : period === 'Weekly' ? 7 : 30;
  const count = (kind: 'sale' | 'sales-return', from: number, to: number) =>
    docs.filter((d) => (kind === 'sale' ? isSale(d) : d.kind === kind) && d.date > shiftDay(today, -to) && d.date <= shiftDay(today, -from)).length;
  const sales = count('sale', 0, span);
  const returns = count('sales-return', 0, span);
  return { sales, returns, salesChange: change(sales, count('sale', span, span * 2)), returnsChange: change(returns, count('sales-return', span, span * 2)) };
}
