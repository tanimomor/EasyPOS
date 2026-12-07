/** The sums of a document, in whole poisha. The server works them out; nobody types them. */

interface Amounts {
  qty: number;
  damageQty: number;
  price: number;
  discount: number;
  billingPrice: number;
}

export interface DocumentCharges {
  transport: number;
  others: number;
  discount: number;
}

/** What one row is worth. A return counts the damaged pieces too, because they come back as well. */
export const lineTotal = (isReturn: boolean, l: Omit<Amounts, 'billingPrice'>) => (isReturn ? l.qty + l.damageQty : l.qty) * (l.price - l.discount);

export function documentTotals(isReturn: boolean, lines: Amounts[], c: DocumentCharges) {
  const total = lines.reduce((a, l) => a + lineTotal(isReturn, l), 0);
  const billingTotal = lines.reduce((a, l) => a + l.qty * l.billingPrice, 0);
  return { total, billingTotal, net: total + c.transport + c.others - c.discount };
}
