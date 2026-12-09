import type { DocumentDto, NextInvoiceDto, Page, PurchaseSummaryDto, SalesSummaryDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { toPoisha, toTaka } from '@/shared/lib/money';
import type { Doc, DocDraft, DocKind, Line } from './types';

const isPurchase = (kind: DocKind) => kind.startsWith('purchase');
const base = (kind: DocKind) => (isPurchase(kind) ? '/purchases' : '/sales');

export const docOf = (d: DocumentDto): Doc => ({
  id: d.id,
  kind: d.kind as DocKind,
  invoiceNo: d.invoiceNo,
  date: d.date,
  time: d.time,
  clientId: d.clientId ?? '',
  clientCode: d.clientCode,
  clientName: d.clientName,
  address: d.address,
  mobile: d.mobile,
  lines: d.lines.map((l, i) => ({
    key: `${d.id}-${i}`,
    itemId: l.productId,
    code: l.code,
    name: l.name,
    unit: l.unit,
    category: l.category,
    qty: l.qty,
    damageQty: l.damageQty,
    price: toTaka(l.price),
    discount: toTaka(l.discount),
    billingPrice: toTaka(l.billingPrice),
    rsPrice: toTaka(l.retailPrice),
    wsPrice: toTaka(l.wholesalePrice),
    note: l.note,
  })),
  remarks: d.remarks,
  transport: toTaka(d.transport),
  others: toTaka(d.others),
  discount: toTaka(d.discount),
  cash: toTaka(d.cash),
  total: toTaka(d.total),
  billingTotal: toTaka(d.billingTotal),
  net: toTaka(d.net),
  due: toTaka(d.due),
  status: d.status,
  entry: d.entry,
  orderId: d.orderId ?? '',
  orderQty: d.orderQty,
  refId: d.refId ?? '',
  employee: d.employee,
  payMode: d.payMode,
  delivered: d.delivered,
});

const lineBody = (l: Line) => ({
  productId: l.itemId,
  qty: l.qty,
  damageQty: l.damageQty,
  price: toPoisha(l.price),
  discount: toPoisha(l.discount),
  billingPrice: toPoisha(l.billingPrice),
  retailPrice: toPoisha(l.rsPrice),
  wholesalePrice: toPoisha(l.wsPrice),
  note: l.note,
});

const bodyOf = (d: DocDraft) => {
  const common = {
    kind: d.kind,
    lines: d.lines.map(lineBody),
    remarks: d.remarks,
    transport: toPoisha(d.transport),
    others: toPoisha(d.others),
    discount: toPoisha(d.discount),
    cash: toPoisha(d.cash),
    orderId: d.orderId || null,
    refId: d.refId || null,
  };
  return isPurchase(d.kind)
    ? { ...common, clientId: d.clientId }
    : { ...common, clientId: d.clientId || null, employee: d.employee, payMode: d.payMode ?? 'Cash', hold: d.hold ?? false };
};

export interface DocQuery {
  page: number;
  limit: number;
  search?: string;
  from?: string;
  to?: string;
  status?: string;
  delivered?: boolean;
}

export const tradeApi = {
  list: async (kind: DocKind, q: DocQuery) => {
    const p = await http.get<Page<DocumentDto>>(base(kind), { kind, ...q });
    return { ...p, items: p.items.map(docOf) };
  },
  nextInvoice: async (kind: DocKind) => (await http.get<NextInvoiceDto>(`${base(kind)}/next-invoice`, { kind })).invoiceNo,
  get: async (kind: DocKind, id: string) => docOf(await http.get<DocumentDto>(`${base(kind)}/${id}`)),
  /** The server works out every sum and moves the stock and the money; only what was entered is sent. */
  create: async (d: DocDraft) => docOf(await http.post<DocumentDto>(base(d.kind), bodyOf(d))),
  /** Writes over a sales order that is not billed yet. */
  update: async (id: string, d: DocDraft) => docOf(await http.put<DocumentDto>(`${base(d.kind)}/${id}`, bodyOf(d))),
  /** Take a held sale out of the hold list, so it can be finished. */
  resume: async (id: string) => docOf(await http.post<DocumentDto>(`/sales/${id}/resume`)),
  deliver: async (id: string) => docOf(await http.post<DocumentDto>(`/sales/${id}/deliver`)),
  salesSummary: () => http.get<SalesSummaryDto>('/sales/summary'),
  purchaseSummary: () => http.get<PurchaseSummaryDto>('/purchases/summary'),
};
