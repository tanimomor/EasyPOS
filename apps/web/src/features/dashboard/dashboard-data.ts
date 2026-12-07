import { isoDate } from '@/shared/lib/format';
import type { DayTotalDto, HourTotalDto, PurchaseSummaryDto, SalesSummaryDto } from '@easypos/shared';
import { round2, sum } from '@/features/trade';
import { toTaka } from '@/shared/lib/money';

/** The server adds up each day; the charts are cut from those days here. Money is in taka. */
export interface Books {
  days: DayTotalDto[];
  /** Today, by hour. */
  salesHours: HourTotalDto[];
  purchaseHours: HourTotalDto[];
}

export const booksOf = (sales: SalesSummaryDto | null, purchases: PurchaseSummaryDto | null): Books => {
  const taka = <T extends { net: number }>(rows: T[] = []) => rows.map((r) => ({ ...r, net: toTaka(r.net) }));
  return { days: taka<DayTotalDto>([...(sales?.days ?? []), ...(purchases?.days ?? [])]), salesHours: taka(sales?.hours), purchaseHours: taka(purchases?.hours) };
};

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

export const label = (iso: string) => `${iso.slice(8, 10)} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
/** "05 Dec 2026" */
export const longDate = (iso: string) => `${label(iso)} ${iso.slice(0, 4)}`;

export interface Series {
  labels: string[];
  sales: number[];
  purchase: number[];
}

/** Sales and purchases for the range: by hour for 1D, by day for 1W and 1M, by week for 3M, by month for 1Y. */
export function rangeSeries(books: Books, range: Range, today = isoDate()): Series {
  if (range === '1D') {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const at = (rows: HourTotalDto[], hour: number) => rows.find((r) => r.hour === hour)?.net ?? 0;
    return { labels: hours.map((i) => `${String(i).padStart(2, '0')}:00`), sales: hours.map((h) => at(books.salesHours, h)), purchase: hours.map((h) => at(books.purchaseHours, h)) };
  }
  const bucket = (n: number, index: (date: string) => number, labelOf: (i: number) => string): Series => {
    const s = Array<number>(n).fill(0);
    const p = Array<number>(n).fill(0);
    for (const d of books.days) {
      const i = index(d.date);
      if (i < 0 || i >= n) continue;
      if (d.kind === 'sale') s[i]! += d.net;
      if (d.kind === 'purchase') p[i]! += d.net;
    }
    return { labels: Array.from({ length: n }, (_, i) => labelOf(i)), sales: s.map(round2), purchase: p.map(round2) };
  };
  if (range === '1W') return bucket(7, (date) => 6 - daysBetween(date, today), (i) => label(shiftDay(today, i - 6)));
  if (range === '1M') return bucket(30, (date) => 29 - daysBetween(date, today), (i) => label(shiftDay(today, i - 29)));
  if (range === '3M') return bucket(13, (date) => 12 - Math.floor(daysBetween(date, today) / 7), (i) => label(shiftDay(today, (i - 12) * 7)));
  const thisMonth = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  return bucket(12, (date) => 11 - (thisMonth - (Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1)), (i) => MONTHS[(((thisMonth - 11 + i) % 12) + 12) % 12]!);
}

export const total = (xs: number[]) => sum(xs);

/** Revenue (sales) and expense (purchases) for each month of a year. */
export function monthly(days: DayTotalDto[], year: string) {
  const revenue = Array<number>(12).fill(0);
  const expense = Array<number>(12).fill(0);
  for (const d of days) {
    if (d.date.slice(0, 4) !== year) continue;
    const m = Number(d.date.slice(5, 7)) - 1;
    if (d.kind === 'sale') revenue[m]! += d.net;
    if (d.kind === 'purchase') expense[m]! += d.net;
  }
  return { revenue: revenue.map(round2), expense: expense.map(round2) };
}

/** How much more (or less) than before, in percent; null when there was nothing before to compare with. */
export const change = (now: number, before: number) => (before > 0 ? round2(((now - before) / before) * 100) : null);

/** Sales and returns in a period, and how each changed from the period before. */
export function customersOverview(days: DayTotalDto[], period: 'Today' | 'Weekly' | 'Monthly', today = isoDate()) {
  const span = period === 'Today' ? 1 : period === 'Weekly' ? 7 : 30;
  const count = (kind: 'sale' | 'sales-return', from: number, to: number) =>
    days.filter((d) => d.kind === kind && d.date > shiftDay(today, -to) && d.date <= shiftDay(today, -from)).reduce((a, d) => a + d.count, 0);
  const sales = count('sale', 0, span);
  const returns = count('sales-return', 0, span);
  return { sales, returns, salesChange: change(sales, count('sale', span, span * 2)), returnsChange: change(returns, count('sales-return', span, span * 2)) };
}
