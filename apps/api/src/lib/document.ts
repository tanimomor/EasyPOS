import type { DocumentDto, DocumentLineDto, DocumentLineInput } from '@easypos/shared';
import type { DocumentRow, LineRow, NewLine } from '../db/document-repository';
import { BadRequestError } from './errors';

/** What the items of a document are called now, to copy into its rows. */
export interface ItemSnapshot {
  code: string;
  name: string;
  unit: string;
  category: string;
  nonCountStock: boolean;
}

export const toNewLines = (lines: DocumentLineInput[], items: Map<string, ItemSnapshot>): NewLine[] =>
  lines.map((l, position) => {
    const item = items.get(l.productId);
    if (!item) throw new BadRequestError('invalid_reference', 'Item does not exist');
    return { ...l, position, code: item.code, name: item.name, unit: item.unit, category: item.category };
  });

export const toLineDto = (l: LineRow): DocumentLineDto => ({
  productId: l.productId,
  code: l.code,
  name: l.name,
  unit: l.unit,
  category: l.category,
  qty: l.qty,
  damageQty: l.damageQty,
  price: l.price,
  discount: l.discount,
  billingPrice: l.billingPrice,
  retailPrice: l.retailPrice,
  wholesalePrice: l.wholesalePrice,
  note: l.note,
});

export const toDocumentDto = <K extends string>(d: DocumentRow<K>, lines: LineRow[]): DocumentDto<K> => ({
  id: d.id,
  kind: d.kind,
  invoiceNo: d.invoiceNo,
  date: d.date,
  time: d.time,
  clientId: d.clientId,
  clientCode: d.clientCode,
  clientName: d.clientName,
  address: d.address,
  mobile: d.mobile,
  lines: lines.filter((l) => l.documentId === d.id).map(toLineDto),
  remarks: d.remarks,
  transport: d.transport,
  others: d.others,
  discount: d.discount,
  cash: d.cash,
  total: d.total,
  billingTotal: d.billingTotal,
  net: d.net,
  due: d.due,
  status: d.status,
  orderId: d.orderId,
  orderQty: d.orderQty,
  refId: d.refId,
  employee: d.employee,
  payMode: d.payMode,
  delivered: d.delivered,
  entry: d.entryBy,
});

/** "PU-202612.17.1": a prefix, the month, the running number of this kind in the shop. */
export const invoiceNumber = (prefix: string, date: string, seq: number) => `${prefix}-${date.slice(0, 7).replace('-', '')}.${seq}.1`;
