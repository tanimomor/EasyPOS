import type {
  AssetDto,
  AttendanceDto,
  BankDto,
  CashTransferDto,
  ClientMoneyDto,
  HonorariumDto,
  ItemWiseDto,
  OtherBillDto,
  Page,
  PendingCheckDto,
  SalaryPaymentDto,
  SalarySettingDto,
  ShopVisitDto,
  TransferListItemDto,
  UtilityDocDto,
  VoucherDto,
  WarrantyDto,
} from '@easypos/shared';
import { clientPaymentsApi, clientReceivesApi, clientsApi, shopVisitsApi } from '@/features/clients';
import { useEmployeesStore } from '@/features/employee';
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

/** A date falls in the range when a side is left blank. */
export const inRange = (date: string, range: Range) => (!range.from || date >= range.from) && (!range.to || date <= range.to);

const listAll = <T>(path: string) => readAll<T>((page, limit) => http.get<Page<T>>(path, { page, limit }));

/** These resources have no date filter on the server, so every row is read once and then kept to its range here. */
async function dated<T, R>(path: string, range: Range, dateOf: (row: T) => string, map: (row: T) => R): Promise<Rows<R>> {
  const result = await listAll<T>(path);
  const rows = result.rows.filter((row) => inRange(dateOf(row), range)).map(map);
  return { rows, cut: result.cut };
}

export const clientMoney = (kind: 'payment' | 'receive', range: Range) => {
  const api = kind === 'payment' ? clientPaymentsApi : clientReceivesApi;
  return readAll<ClientMoneyDto>((page, limit) => api.list({ page, limit, ...range })).then((r) => ({ ...r, rows: r.rows.map((d) => ({ ...d, amount: toTaka(d.amount), discount: toTaka(d.discount) })) }));
};

export const shopVisits = (range: Range) => readAll<ShopVisitDto>((page, limit) => shopVisitsApi.list(page, limit)).then((r) => ({ ...r, rows: r.rows.filter((v) => inRange(v.visitDate, range)) }));

export const salaryPayments = (range: Range) => dated<SalaryPaymentDto, SalaryPaymentDto & { amount: number }>('/salary-payments', range, (d) => d.date, (d) => ({ ...d, amount: toTaka(d.amount) }));

export const salarySettings = (range: Range) =>
  dated<SalarySettingDto, SalarySettingDto>('/salary-settings', range, (d) => d.date, (d) => ({ ...d, basic: toTaka(d.basic), overTimeAmount: toTaka(d.overTimeAmount), absentAmount: toTaka(d.absentAmount), totalSalary: toTaka(d.totalSalary), grandTotal: toTaka(d.grandTotal) }));

export interface AttendanceRow {
  date: string;
  employee: string;
  mark: 'P' | 'A' | 'L';
}

/** One row per date and the one employee it marks, with the employee's name resolved, never trusted from the row. */
export const attendance = async (range: Range): Promise<Rows<AttendanceRow>> => {
  if (useEmployeesStore.getState().status !== 'ready') await useEmployeesStore.getState().load();
  const names = new Map(useEmployeesStore.getState().employees.map((e) => [e.id, e.name]));
  const result = await listAll<AttendanceDto>('/attendance');
  const rows = result.rows
    .filter((r) => inRange(r.date, range))
    .flatMap((r) => Object.entries(r.marks).map(([employeeId, mark]) => ({ date: r.date, employee: names.get(employeeId) ?? employeeId, mark })));
  return { rows, cut: result.cut };
};

export const bankAccounts = () => listAll<BankDto>('/banks').then((r) => ({ ...r, rows: r.rows.map((b) => ({ ...b, opening: toTaka(b.opening), balance: toTaka(b.balance) })) }));

export const pendingChecks = (range: Range) => dated<PendingCheckDto, PendingCheckDto & { amount: number }>('/pending-checks', range, (d) => d.date, (d) => ({ ...d, amount: toTaka(d.amount) }));

export const assets = (range: Range) =>
  dated<AssetDto, AssetDto>('/assets', range, (d) => d.purchaseDate, (d) => ({ ...d, cost: toTaka(d.cost), salvage: toTaka(d.salvage), bookValue: toTaka(d.bookValue) }));

export const warranties = (range: Range) => dated<WarrantyDto, WarrantyDto>('/warranties', range, (d) => d.date, (d) => ({ ...d, supplierCost: toTaka(d.supplierCost), total: toTaka(d.total), paid: toTaka(d.paid) }));

export const otherBills = (range: Range) => dated<OtherBillDto, OtherBillDto>('/other-bills', range, (d) => d.date, (d) => ({ ...d, cash: toTaka(d.cash), total: toTaka(d.total), due: toTaka(d.due) }));

export const itemWise = (kind: 'income' | 'expense', range: Range) =>
  dated<ItemWiseDto, ItemWiseDto>(`/item-wise-${kind}s`, range, (d) => d.date, (d) => ({ ...d, amount: toTaka(d.amount), discount: toTaka(d.discount) }));

export const vouchers = (kind: 'income' | 'expense', range: Range) =>
  dated<VoucherDto, VoucherDto>(`/account-${kind}s`, range, (d) => d.date, (d) => ({ ...d, cash: toTaka(d.cash), total: toTaka(d.total) }));

export const utilityDocs = (kind: 'quotation' | 'chalan', range: Range) =>
  dated<UtilityDocDto, UtilityDocDto>(`/${kind}s`, range, (d) => d.date, (d) => ({ ...d, transport: toTaka(d.transport), others: toTaka(d.others), discountAmt: toTaka(d.discountAmt), cash: toTaka(d.cash), total: toTaka(d.total), net: toTaka(d.net), due: toTaka(d.due) }));

export const honoraria = (range: Range) => dated<HonorariumDto, HonorariumDto>('/honoraria', range, (d) => d.date, (d) => ({ ...d, total: toTaka(d.total) }));

export const cashTransfers = (range: Range) => dated<CashTransferDto, CashTransferDto & { amount: number }>('/cash-transfers', range, (d) => d.date, (d) => ({ ...d, amount: toTaka(d.amount) }));
