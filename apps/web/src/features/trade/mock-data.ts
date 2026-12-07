import { isoDate } from '@/shared/lib/format';
import { useClientsStore } from '@/features/clients';
import { useItemsStore, nameOf } from '@/features/items';
import { totalsOf } from './calc';
import type { Doc, DocKind, Line } from './types';

export const PREFIX: Record<DocKind, string> = {
  'purchase-order': 'PO',
  purchase: 'PU',
  'purchase-return': 'PR',
  'sales-order': 'SO',
  sale: 'SI',
  'sales-return': 'SR',
};

/** The number each kind of document starts counting from; the made-up ones use the first numbers. */
export const START: Record<DocKind, number> = {
  'purchase-order': 41,
  purchase: 172,
  'purchase-return': 12,
  'sales-order': 63,
  sale: 351,
  'sales-return': 20,
};

export const invoiceNo = (kind: DocKind, seq: number, date = isoDate()) => `${PREFIX[kind]}-${date.slice(0, 7).replace('-', '')}.${seq}.18.12`;

/** A date n days before today. */
export const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDate(d);
};

type MockLine = [code: string, qty: number, price?: number, extra?: Partial<Line>];
interface MockDoc {
  kind: DocKind;
  ago: number;
  client: string;
  lines: MockLine[];
  status?: string;
  cashPct?: number;
  entry?: string;
  delivered?: boolean;
  transport?: number;
}

/** Documents already in the books, so the lists are not empty. Their stock and account effects are not applied: the mock items already have their stock. */
const MOCK: MockDoc[] = [
  { kind: 'purchase-order', ago: 9, client: 'Walton Distribution', status: 'Received', lines: [['I2650101', 100, 80], ['I2650102', 200, 30]] },
  { kind: 'purchase-order', ago: 4, client: 'Anker Bangladesh', status: 'Pending', lines: [['I2650103', 300, 19], ['I126125', 40, 140]] },
  { kind: 'purchase-order', ago: 1, client: 'Star Traders', status: 'Pending', lines: [['I1218181', 120, 48]] },
  { kind: 'purchase', ago: 8, client: 'Walton Distribution', cashPct: 1, lines: [['I2650101', 100, 80], ['I2650102', 200, 30]] },
  { kind: 'purchase', ago: 6, client: 'Cosmetics Hub', cashPct: 0.5, lines: [['8904006307359', 24, 383], ['8904006307427', 24, 350]] },
  { kind: 'purchase', ago: 3, client: 'Hikvision BD', cashPct: 0, transport: 300, lines: [['I2589418', 10, 450]] },
  { kind: 'purchase-return', ago: 5, client: 'Cosmetics Hub', cashPct: 0, lines: [['8904006307359', 2, 383, { damageQty: 1 }]] },
];

export function buildDocs(): { docs: Doc[]; counters: Record<DocKind, number> } {
  const items = useItemsStore.getState();
  const clients = useClientsStore.getState().clients;
  const counters = { ...START };
  const docs: Doc[] = [];
  let n = 1;
  // Oldest first, so the newest gets the highest number.
  for (const m of [...MOCK].sort((a, b) => b.ago - a.ago)) {
    const client = clients.find((c) => c.name === m.client);
    const lines: Line[] = m.lines.flatMap(([code, qty, price, extra], i) => {
      const item = items.items.find((x) => x.code === code);
      if (!item) return [];
      const p = price ?? (m.kind.startsWith('purchase') ? item.purchasePrice : item.salesPrice);
      return [{ key: `m${n}-${i}`, itemId: item.id, code, name: item.name, unit: nameOf(items.units, item.unitId), qty, damageQty: 0, price: p, discount: 0, billingPrice: p, rsPrice: item.salesPrice, wsPrice: item.wholesalePrice, note: '', ...extra }];
    });
    const base = { transport: m.transport ?? 0, others: 0, discount: 0 };
    const t0 = totalsOf(m.kind, lines, { ...base, cash: 0 });
    const cash = Math.round(t0.net * (m.cashPct ?? 1));
    const t = totalsOf(m.kind, lines, { ...base, cash });
    const seq = counters[m.kind]++;
    const date = daysAgo(m.ago);
    docs.push({
      id: `doc${n++}`,
      kind: m.kind,
      invoiceNo: invoiceNo(m.kind, seq, date),
      date,
      clientId: client?.id ?? '',
      clientName: client?.name ?? 'Cash',
      address: client?.address ?? '',
      mobile: client?.mobile ?? '',
      lines,
      remarks: '',
      transport: base.transport,
      others: 0,
      discountPct: 0,
      discount: 0,
      cash,
      total: t.total,
      billingTotal: t.billingTotal,
      net: t.net,
      due: t.due,
      status: m.status ?? (m.kind.endsWith('return') ? 'Returned' : m.kind === 'purchase-order' || m.kind === 'sales-order' ? 'Pending' : 'Complete'),
      entry: m.entry ?? 'Demo',
      orderId: '',
      refId: '',
      employee: '',
      delivered: m.delivered ?? false,
    });
  }
  return { docs: docs.reverse(), counters };
}
