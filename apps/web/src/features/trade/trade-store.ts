import { create } from 'zustand';
import { useClientsStore, clientsOf } from '@/features/clients';
import { useItemsStore } from '@/features/items';
import { isoDate } from '@/shared/lib/format';
import { fail, ok, type Result } from '@/shared/lib/result';
import { totalsOf } from './calc';
import { buildDocs, invoiceNo } from './mock-data';
import type { Doc, DocDraft, DocKind } from './types';

interface Data {
  docs: Doc[];
  counters: Record<DocKind, number>;
  idCounter: number;
}

interface Actions {
  nextInvoiceNo: (kind: DocKind) => string;
  /**
   * Save a document. A purchase or a sale also moves stock and adds lines to the client's account;
   * an order moves nothing; a held sale is only parked.
   */
  submitDoc: (draft: DocDraft) => Result<Doc>;
  /** Take a held sale out of the hold list, so it can be finished. */
  resumeHold: (id: string) => Doc | undefined;
  markDelivered: (id: string) => Result;
}

export type TradeState = Data & Actions;

export const initialData = (): Data => {
  const { docs, counters } = buildDocs();
  return { docs, counters, idCounter: 1000 };
};

const needsSupplier = (k: DocKind) => k === 'purchase-order' || k === 'purchase' || k === 'purchase-return';
const label: Record<DocKind, string> = {
  'purchase-order': 'purchase order',
  purchase: 'purchase',
  'purchase-return': 'purchase return',
  'sales-order': 'sales order',
  sale: 'sale',
  'sales-return': 'sales return',
};

export const useTradeStore = create<TradeState>((set, get) => ({
  ...initialData(),

  nextInvoiceNo: (kind) => invoiceNo(kind, get().counters[kind]),

  submitDoc: (d) => {
    const s = get();
    if (d.lines.length === 0) return fail('Add at least one item to the list first.');
    if (d.transport < 0 || d.others < 0 || d.discount < 0 || d.cash < 0) return fail('Transport, Other\'s, Discount and Cash Amount must be zero or more.');

    const clientsState = useClientsStore.getState();
    const client = clientsState.clients.find((c) => c.id === d.clientId);
    if (needsSupplier(d.kind) && !client) return fail('Choose the supplier first.');
    if (client && !clientsOf(clientsState.clients, needsSupplier(d.kind) ? 'supplier' : 'customer').some((c) => c.id === client.id)) {
      return fail(`${client.name} cannot be used here: a ${needsSupplier(d.kind) ? 'supplier' : 'customer'} is needed.`);
    }

    const t = totalsOf(d.kind, d.lines, { transport: d.transport, others: d.others, discount: d.discount, cash: d.cash });
    const orderLike = d.kind === 'purchase-order' || d.kind === 'sales-order';
    const cash = orderLike ? 0 : Math.min(d.cash, t.net);
    const due = orderLike ? 0 : Math.max(0, t.net - cash);

    // Credit: a sale on account needs a customer, and the account may not pass the credit limit.
    if (d.kind === 'sale' && !d.hold && due > 0) {
      if (!client) return fail('A sale with an amount due needs a customer. Choose one, or take the full amount.');
      const owes = currentBalance(client.id);
      if (owes + due > client.creditLimit) return fail(`${client.name} would owe ${owes + due} but the credit limit is ${client.creditLimit}.`);
    }

    const seq = s.counters[d.kind];
    const doc: Doc = {
      id: `doc${s.idCounter}`,
      kind: d.kind,
      invoiceNo: invoiceNo(d.kind, seq, d.date),
      date: d.date,
      time: new Date().toTimeString().slice(0, 5),
      clientId: client?.id ?? '',
      clientName: client?.name ?? 'Cash',
      address: client?.address ?? '',
      mobile: client?.mobile ?? '',
      lines: d.lines,
      remarks: d.remarks,
      transport: d.transport,
      others: d.others,
      discountPct: d.discountPct,
      discount: d.discount,
      cash,
      total: t.total,
      billingTotal: t.billingTotal,
      net: t.net,
      due,
      status: d.hold ? 'Hold' : defaultStatus(d.kind),
      entry: 'Demo',
      orderId: d.orderId,
      refId: d.refId,
      employee: d.employee,
      payMode: d.payMode ?? 'Cash',
      delivered: false,
    };

    let docs = [doc, ...s.docs];
    if (!d.hold) {
      applyEffects(doc);
      // The order this was made from is now done.
      if (d.orderId) docs = docs.map((x) => (x.id === d.orderId ? { ...x, status: d.kind === 'purchase' ? 'Received' : 'Billed' } : x));
    }
    set({ docs, counters: { ...s.counters, [d.kind]: seq + 1 }, idCounter: s.idCounter + 1 });
    return ok(doc);
  },

  resumeHold: (id) => {
    const doc = get().docs.find((x) => x.id === id && x.status === 'Hold');
    if (doc) set((s) => ({ docs: s.docs.filter((x) => x.id !== id) }));
    return doc;
  },

  markDelivered: (id) => {
    const doc = get().docs.find((x) => x.id === id);
    if (!doc || doc.kind !== 'sale') return fail('This sale was not found.');
    if (doc.delivered) return fail('This sale is already delivered.');
    set((s) => ({ docs: s.docs.map((x) => (x.id === id ? { ...x, delivered: true } : x)) }));
    return ok(undefined);
  },
}));

export const resetTradeStore = () => useTradeStore.setState({ ...initialData() });

const defaultStatus = (k: DocKind) => (k === 'purchase-order' || k === 'sales-order' ? 'Pending' : k.endsWith('return') ? 'Returned' : 'Complete');

const currentBalance = (clientId: string) => {
  const c = useClientsStore.getState();
  const client = c.clients.find((x) => x.id === clientId);
  return client ? client.opening + c.ledger.filter((l) => l.clientId === clientId).reduce((a, l) => a + l.amount, 0) : 0;
};

/** Stock and the client's account. Lines are only added, never edited. */
function applyEffects(doc: Doc) {
  const items = useItemsStore.getState();
  const clients = useClientsStore.getState();
  const stockSign: Partial<Record<DocKind, 1 | -1>> = { purchase: 1, 'purchase-return': -1, sale: -1, 'sales-return': 1 };
  const sign = stockSign[doc.kind];
  if (sign) {
    for (const l of doc.lines) {
      const item = items.items.find((i) => i.id === l.itemId);
      if (!item || item.nonCountStock) continue;
      // Damaged pieces of a sales return do not go back on the shelf.
      const moved = doc.kind === 'purchase-return' ? l.qty + l.damageQty : l.qty;
      items.adjustStock(l.itemId, sign * moved);
      if (doc.kind === 'purchase') items.setPrices(l.itemId, { purchasePrice: l.price, salesPrice: l.rsPrice, wholesalePrice: l.wsPrice });
    }
  }
  if (!doc.clientId) return;
  const add = (kind: 'sale' | 'sale-return' | 'receipt' | 'purchase' | 'purchase-return' | 'payment', amount: number) => {
    if (amount !== 0) clients.addLedger({ clientId: doc.clientId, date: doc.date || isoDate(), kind, ref: doc.invoiceNo, amount });
  };
  switch (doc.kind) {
    case 'sale':
      add('sale', doc.net);
      add('receipt', -doc.cash);
      break;
    case 'sales-return':
      add('sale-return', -doc.net);
      add('payment', doc.cash);
      break;
    case 'purchase':
      add('purchase', -doc.net);
      add('payment', doc.cash);
      break;
    case 'purchase-return':
      add('purchase-return', doc.net);
      add('receipt', -doc.cash);
      break;
  }
}

export const docLabel = (k: DocKind) => label[k];
