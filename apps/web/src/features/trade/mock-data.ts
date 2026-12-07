import { isoDate } from '@/shared/lib/format';
import { useClientsStore } from '@/features/clients';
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

export const EMPLOYEES = [
  { id: 'E-01', name: 'Amzad' },
  { id: 'E-02', name: 'Rakib' },
  { id: 'E-03', name: 'Sumon' },
];

export const invoiceNo = (kind: DocKind, seq: number, date = isoDate()) => `${PREFIX[kind]}-${date.slice(0, 7).replace('-', '')}.${seq}.18.12`;

/** A date n days before today. */
export const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDate(d);
};

/** The few items the made-up documents mention. They are written out here, so the documents do not depend on the shop's real items. */
const CATALOGUE: Record<string, { name: string; category: string; purchase: number; sales: number }> = {
  '8904006307359': { name: 'W/S B.Spray Bronze 120ml', category: 'Perfume', purchase: 383, sales: 531 },
  '8904006307427': { name: 'W/S Code B.Spray Gold 120ml', category: 'Perfume', purchase: 350, sales: 531 },
  I126183: { name: 'T Shirt Polo', category: 'Shirt', purchase: 590, sales: 1250 },
  I1218181: { name: 'Walton Led Light', category: 'Accessories', purchase: 50, sales: 60 },
  I1218177: { name: 'cake', category: 'Food', purchase: 400, sales: 500 },
  I1218176: { name: 'chocolate cake', category: 'Food', purchase: 400, sales: 680 },
  I126125: { name: 'Photo Album IV', category: 'Photo', purchase: 150, sales: 200 },
  I2589418: { name: 'A4Tech Keybord', category: 'Electronics', purchase: 450, sales: 520 },
  I2650101: { name: 'BSRM 10MM Ms road', category: 'Chemical', purchase: 83, sales: 90 },
  I2650102: { name: 'UTP Cable Per Meter', category: 'Wire Cable', purchase: 32, sales: 38 },
  I2650103: { name: 'PVC', category: 'Wire Cable', purchase: 20, sales: 26 },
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
  // Sales. The first ten waiting for delivery are the rows of the Sales Delivery design.
  { kind: 'sale', ago: 2, client: 'Jawad Bin Amzad (1248)', lines: [['I126183', 2, 1250]] },
  { kind: 'sale', ago: 2, client: '', lines: [['I2650103', 1, 20]] },
  { kind: 'sale', ago: 5, client: '', lines: [['I1218177', 1, 400]] },
  { kind: 'sale', ago: 5, client: '', lines: [['I1218176', 2, 900]] },
  { kind: 'sale', ago: 5, client: '', lines: [['I2589418', 4, 985.75]] },
  { kind: 'sale', ago: 7, client: '', lines: [['I126183', 1, 1250], ['I1218181', 2, 155]] },
  { kind: 'sale', ago: 7, client: '', lines: [['I1218181', 2, 400], ['I2650102', 1, 440]] },
  { kind: 'sale', ago: 7, client: 'Asif', cashPct: 0, lines: [['I2650103', 1, 20]] },
  { kind: 'sale', ago: 8, client: '', lines: [['I2650103', 10, 20]] },
  { kind: 'sale', ago: 9, client: '', lines: [['I2650103', 2, 20]] },
  { kind: 'sale', ago: 70, client: 'Mijanur Rahman', delivered: true, lines: [['I126183', 2, 1250]] },
  { kind: 'sale', ago: 75, client: 'Kasem', delivered: true, lines: [['I2650101', 20, 90]] },
  { kind: 'sale', ago: 80, client: 'Rahim Store', delivered: true, lines: [['I2650102', 100, 38]] },
  { kind: 'sale', ago: 85, client: '', delivered: true, lines: [['I1218177', 6, 500]] },
  { kind: 'sale', ago: 1, client: '', status: 'Hold', cashPct: 0, lines: [['I1218177', 1, 400]] },
  { kind: 'sales-order', ago: 6, client: 'Karim Traders', status: 'Pending', lines: [['I2650101', 50, 90], ['I2650102', 100, 38]] },
  { kind: 'sales-order', ago: 3, client: 'Nila Boutique', status: 'Pending', lines: [['I126183', 4, 1250]] },
  { kind: 'sales-order', ago: 12, client: 'Rahim Store', status: 'Billed', lines: [['I1218181', 30, 60]] },
  { kind: 'sales-return', ago: 4, client: 'Kasem', cashPct: 1, lines: [['I2650101', 2, 90]] },
  { kind: 'sales-return', ago: 10, client: '', cashPct: 1, lines: [['I1218177', 1, 500, { damageQty: 1 }]] },
];

export function buildDocs(): { docs: Doc[]; counters: Record<DocKind, number> } {
  const clients = useClientsStore.getState().clients;
  const counters = { ...START };
  const docs: Doc[] = [];
  let n = 1;
  // Oldest first, so the newest gets the highest number.
  for (const m of [...MOCK].sort((a, b) => b.ago - a.ago)) {
    const client = clients.find((c) => c.name === m.client);
    const lines: Line[] = m.lines.flatMap(([code, qty, price, extra], i) => {
      const item = CATALOGUE[code];
      if (!item) return [];
      const p = price ?? (m.kind.startsWith('purchase') ? item.purchase : item.sales);
      return [{ key: `m${n}-${i}`, itemId: `mock-${code}`, code, name: item.name, unit: 'Pcs', category: item.category, qty, damageQty: 0, price: p, discount: 0, billingPrice: p, rsPrice: item.sales, wsPrice: Math.round((item.purchase + item.sales) / 2), note: '', ...extra }];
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
      time: `${String(9 + (n % 9)).padStart(2, '0')}:${String((n * 7) % 60).padStart(2, '0')}`,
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
      payMode: 'Cash',
      delivered: m.delivered ?? false,
    });
  }
  return { docs: docs.reverse(), counters };
}
