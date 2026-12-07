import type { Page, TransferListItemDto } from '@easypos/shared';
import { clientsApi } from '@/features/clients';
import { nameOf, productsApi, useGroupsStore } from '@/features/items';
import { tradeApi, type Doc, type DocKind } from '@/features/trade';
import { http } from '@/shared/api/http';
import { toTaka } from '@/shared/lib/money';

/** The most rows one report reads, so a very long range never runs on and on. */
export const ROW_LIMIT = 2000;
const PAGE = 100;

export interface Rows<T> {
  rows: T[];
  /** There were more rows than the limit: the sums are of the rows shown only. */
  cut: boolean;
}

/** Reads a paged list page by page until it ends or reaches the limit. */
export async function readAll<T>(fetch: (page: number, limit: number) => Promise<Page<T>>, limit = ROW_LIMIT): Promise<Rows<T>> {
  const rows: T[] = [];
  for (let page = 1; ; page++) {
    const result = await fetch(page, PAGE);
    rows.push(...result.items);
    if (page >= result.pages) return { rows: rows.slice(0, limit), cut: rows.length > limit };
    if (rows.length >= limit) return { rows: rows.slice(0, limit), cut: true };
  }
}

export interface Range {
  from: string;
  to: string;
}

export const documents = (kind: DocKind, range: Range) => readAll<Doc>((page, limit) => tradeApi.list(kind, { page, limit, ...range }));
export const items = () => readAll((page, limit) => productsApi.list({ page, limit }));
export const clients = () => readAll((page, limit) => clientsApi.list({ page, limit }));

export const transfers = async (range: Range) => {
  const result = await readAll((page, limit) => http.get<Page<TransferListItemDto>>('/transfers', { page, limit, ...range }));
  return { ...result, rows: result.rows.map((t) => ({ ...t, outPrice: toTaka(t.outPrice), inPrice: toTaka(t.inPrice) })) };
};

/** The category, department and company names of items. */
export async function groupNames() {
  if (useGroupsStore.getState().status !== 'ready') await useGroupsStore.getState().load();
  const { categories, companies, departments } = useGroupsStore.getState();
  return { category: (id: string) => nameOf(categories, id), company: (id: string) => nameOf(companies, id), department: (id: string) => nameOf(departments, id) };
}

export interface EmployeeRow {
  employee: string;
  invoices: number;
  qty: number;
  net: number;
  due: number;
}

/** Sales added up by the employee chosen on them. */
export function byEmployee(sales: Doc[]): EmployeeRow[] {
  const map = new Map<string, EmployeeRow>();
  for (const d of sales) {
    const employee = d.employee || 'Not chosen';
    const row = map.get(employee) ?? { employee, invoices: 0, qty: 0, net: 0, due: 0 };
    row.invoices += 1;
    row.qty += d.lines.reduce((a, l) => a + l.qty, 0);
    row.net += d.net;
    row.due += d.due;
    map.set(employee, row);
  }
  return [...map.values()].sort((a, b) => b.net - a.net);
}

export interface DamageRow {
  date: string;
  invoiceNo: string;
  from: string;
  party: string;
  code: string;
  name: string;
  qty: number;
  amount: number;
}

/** The damaged pieces written on returns. */
export const damaged = (docs: Doc[]): DamageRow[] =>
  docs
    .flatMap((d) =>
      d.lines
        .filter((l) => l.damageQty > 0)
        .map((l) => ({
          date: d.date,
          invoiceNo: d.invoiceNo,
          from: d.kind === 'sales-return' ? 'Sales Return' : 'Purchase Return',
          party: d.clientName,
          code: l.code,
          name: l.name,
          qty: l.damageQty,
          amount: l.damageQty * (l.price - l.discount),
        })),
    )
    .sort((a, b) => (a.date < b.date ? 1 : -1));
