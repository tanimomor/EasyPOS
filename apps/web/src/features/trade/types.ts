export type DocKind = 'purchase-order' | 'purchase' | 'purchase-return' | 'sales-order' | 'sale' | 'sales-return';

/** One row of an invoice. `price` is the purchase or the sales price, whichever the document uses. */
export interface Line {
  key: string;
  itemId: string;
  code: string;
  name: string;
  unit: string;
  /** The item's category name, for the Dashboard's Top Categories. */
  category: string;
  qty: number;
  /** Returns only: pieces that came back damaged. */
  damageQty: number;
  price: number;
  /** Sales: taken off each piece. */
  discount: number;
  /** Purchase: the price on the supplier's bill. */
  billingPrice: number;
  /** Purchase: the retail and wholesale price the item is sold at from now on. */
  rsPrice: number;
  wsPrice: number;
  note: string;
}

export interface Doc {
  id: string;
  kind: DocKind;
  invoiceNo: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM" the document was saved, for the hourly chart. */
  time: string;
  /** Empty for a customer who just walks in ("Cash"). */
  clientId: string;
  clientCode: string;
  clientName: string;
  address: string;
  mobile: string;
  lines: Line[];
  remarks: string;
  transport: number;
  others: number;
  /** The special discount, as an amount. */
  discount: number;
  cash: number;
  total: number;
  billingTotal: number;
  net: number;
  due: number;
  status: string;
  entry: string;
  /** A purchase made from an order, or a sale made from an order. */
  orderId: string;
  /** How many pieces that order asked for. */
  orderQty: number;
  /** A return made against this invoice. */
  refId: string;
  employee: string;
  payMode: string;
  delivered: boolean;
}

export interface DocDraft {
  kind: DocKind;
  clientId: string;
  lines: Line[];
  remarks: string;
  transport: number;
  others: number;
  discount: number;
  cash: number;
  orderId: string;
  refId: string;
  employee: string;
  /** Cash, Card ... Defaults to Cash. */
  payMode?: string;
  /** Park it instead of completing it (POS and Add Sales). */
  hold?: boolean;
}
