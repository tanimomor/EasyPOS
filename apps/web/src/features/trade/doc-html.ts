import { formatDate, formatFixed } from '@/shared/lib/format';
import { esc, POPUP_BLOCKED, printDocument } from '@/shared/lib/print';
import { lineAmount } from './calc';
import type { Doc, DocKind } from './types';

export const KIND_TITLE: Record<DocKind, string> = {
  'purchase-order': 'Purchase Order',
  purchase: 'Purchase',
  'purchase-return': 'Purchase Return',
  'sales-order': 'Sales Order',
  sale: 'Sales Invoice',
  'sales-return': 'Sales Return',
};

/** The invoice as html, for the "View" box and for printing. Every value is escaped. */
export function docHtml(doc: Doc): string {
  const ret = doc.kind.endsWith('return');
  const rows = doc.lines
    .map(
      (l, i) =>
        `<tr><td>${i + 1}</td><td>${esc(l.code)}</td><td>${esc(l.name)}</td><td>${esc(l.unit)}</td><td class="n">${l.qty}</td>${ret ? `<td class="n">${l.damageQty}</td>` : ''}<td class="n">${formatFixed(l.price)}</td><td class="n">${formatFixed(lineAmount(doc.kind, l))}</td></tr>`,
    )
    .join('');
  const sum = (label: string, v: number) => `<tr><td colspan="${ret ? 7 : 6}" class="n">${label}</td><td class="n">${formatFixed(v)}</td></tr>`;
  const orderLike = doc.kind === 'purchase-order' || doc.kind === 'sales-order';
  return `<style>table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #ddd;padding:4px 6px;text-align:left}.n{text-align:right}</style>
<h3>${esc(KIND_TITLE[doc.kind])} ${esc(doc.invoiceNo)}</h3>
<p>${esc(formatDate(doc.date))} · ${esc(doc.clientName)} ${esc(doc.mobile)} ${esc(doc.address)}</p>
<table><thead><tr><th>SL</th><th>Item ID</th><th>Item Name</th><th>Unit</th><th class="n">Qty</th>${ret ? '<th class="n">Damage</th>' : ''}<th class="n">Price</th><th class="n">Amount</th></tr></thead><tbody>${rows}</tbody><tfoot>
${sum('Total', doc.total)}${orderLike ? '' : sum('Transport', doc.transport) + sum("Other's", doc.others) + sum('Discount', doc.discount) + sum('Net Total', doc.net) + sum('Cash', doc.cash) + sum('Due', doc.due)}
</tfoot></table>${doc.remarks ? `<p>Remarks: ${esc(doc.remarks)}</p>` : ''}`;
}

/** Print the invoice. Tells the person when the browser blocks the window. */
export function printDoc(doc: Doc, onBlocked: (message: string) => void) {
  if (!printDocument(doc.invoiceNo, docHtml(doc))) onBlocked(POPUP_BLOCKED);
}
