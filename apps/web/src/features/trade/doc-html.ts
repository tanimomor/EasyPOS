import { useAuth } from '@/features/auth/auth-store';
import { amountInWords } from '@/shared/lib/amount-words';
import { formatFixed, formatNumber } from '@/shared/lib/format';
import { esc, POPUP_BLOCKED, printDocument } from '@/shared/lib/print';
import { lineAmount, sum } from './calc';
import type { Doc, DocKind } from './types';

export const KIND_TITLE: Record<DocKind, string> = {
  'purchase-order': 'Purchase Order',
  purchase: 'Purchase',
  'purchase-return': 'Purchase Return',
  'sales-order': 'Sales Order',
  sale: 'Sales Invoice',
  'sales-return': 'Sales Return',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-09" -> "09 Dec 2026" */
const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d} ${MONTHS[Number(m) - 1]} ${y}` : iso;
};

// Scoped to .inv so the view box does not restyle the app. currentColor keeps it readable on screen and on paper.
const STYLE = `<style>
.inv{font-size:13px;line-height:1.5}
.inv h3{margin:0 0 12px;text-align:center;font-size:20px}
.inv__box{border:1px solid currentColor;margin-bottom:8px}
.inv__head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid currentColor;font-weight:700}
.inv__badge{border:1px solid currentColor;border-radius:99px;padding:0 10px;font-size:11px;text-transform:uppercase}
.inv__cols{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px;padding:8px 10px}
.inv dl{display:grid;grid-template-columns:auto auto;gap:0 16px;margin:0}
.inv dd{margin:0}
.inv table{border-collapse:collapse;width:100%}
.inv th,.inv td{border:1px solid currentColor;padding:3px 6px;text-align:left}
.inv .n{text-align:right}
.inv__remarks{flex:1;min-width:140px;font-style:italic}
.inv__words{padding:6px 10px;font-style:italic}
.inv__signs{display:flex;justify-content:space-around;margin-top:56px;text-align:center}
.inv__signs div{min-width:130px}
.inv__signs span{display:block;border-top:1px solid currentColor;padding-top:2px}
</style>`;

const pairs = (rows: [string, string][]) =>
  `<dl>${rows
    .filter(([, value]) => value)
    .map(([label, value]) => `<dt>${label}:</dt><dd>${esc(value)}</dd>`)
    .join('')}</dl>`;

/** The invoice as html, for the "View" box and for printing. Every value is escaped. */
export function docHtml(doc: Doc): string {
  const ret = doc.kind.endsWith('return');
  const orderLike = doc.kind.endsWith('order');
  const party = doc.kind.startsWith('sale') ? 'Customer' : 'Supplier';
  const qty = sum(doc.lines.map((l) => l.qty));
  const damage = sum(doc.lines.map((l) => l.damageQty));
  const rows = doc.lines
    .map(
      (l, i) =>
        `<tr><td>${i + 1}</td><td>(${esc(l.code)}) ${esc(l.name)}</td><td>${esc(l.unit)}</td><td class="n">${formatNumber(l.qty)}</td>${ret ? `<td class="n">${formatNumber(l.damageQty)}</td>` : ''}<td class="n">${formatFixed(l.discount)}</td><td class="n">${formatFixed(l.price)}</td><td class="n">${formatFixed(lineAmount(doc.kind, l))}</td></tr>`,
    )
    .join('');
  const totals: [string, string][] = [
    ['Total Quantity', formatNumber(qty + (ret ? damage : 0))],
    ['Total Amount', formatFixed(doc.total)],
  ];
  if (!orderLike) {
    if (doc.transport) totals.push(['Transport', formatFixed(doc.transport)]);
    if (doc.others) totals.push(["Other's", formatFixed(doc.others)]);
    if (doc.discount) totals.push(['Discount', formatFixed(doc.discount)]);
    totals.push(['Net Total', formatFixed(doc.net)], ['Cash', formatFixed(doc.cash)], ['Due', formatFixed(doc.due)]);
  }
  const title = KIND_TITLE[doc.kind].endsWith('Invoice') ? KIND_TITLE[doc.kind] : `${KIND_TITLE[doc.kind]} Invoice`;
  const badge = orderLike ? 'Order' : ret ? 'Return' : doc.due > 0 ? 'Due' : 'Paid';
  return `${STYLE}<div class="inv">
<h3>${esc(useAuth.getState().tenant?.name ?? '')}</h3>
<div class="inv__box">
<div class="inv__head"><span>${title}</span><span class="inv__badge">${badge}</span></div>
<div class="inv__cols">
${pairs([
  ['Invoice No', doc.invoiceNo],
  [`${party} ID`, doc.clientCode],
  [`${party} Name`, doc.clientName],
  ['Address', doc.address],
  ['Mobile', doc.mobile],
])}
${pairs([
  [orderLike ? 'Order Date' : 'Date', longDate(doc.date)],
  ['Entry By', doc.entry],
])}
</div></div>
<table><thead><tr><th>SL</th><th>Item Details</th><th>Unit</th><th class="n">Qty</th>${ret ? '<th class="n">Damage</th>' : ''}<th class="n">Discount</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>${rows}</tbody>
<tfoot><tr><th colspan="3" class="n">Total</th><th class="n">${formatNumber(qty)}</th>${ret ? `<th class="n">${formatNumber(damage)}</th>` : ''}<th></th><th></th><th class="n">${formatFixed(doc.total)}</th></tr></tfoot></table>
<div class="inv__box inv__cols"><div class="inv__remarks">Remarks: ${esc(doc.remarks)}</div>${pairs(totals)}</div>
<div class="inv__box inv__words"><b>In Words:</b> ${amountInWords(orderLike ? doc.total : doc.net)}</div>
<div class="inv__signs"><div>${esc(doc.entry)}<span>${orderLike ? 'Ordered By' : 'Prepared By'}</span></div><div>&nbsp;<span>Verified By</span></div></div>
</div>`;
}

/** Print the invoice. Tells the person when the browser blocks the window. */
export function printDoc(doc: Doc, onBlocked: (message: string) => void) {
  if (!printDocument(doc.invoiceNo, docHtml(doc))) onBlocked(POPUP_BLOCKED);
}
