import { documentTotals, type ClientDto, type DocumentDto, type ProductDto, type RoadDto } from '@easypos/shared';
import { isoDate } from '@/shared/lib/format';

/**
 * Clients, purchases and sales of the fake API. Only what the screen tests need: the rules about stock and money
 * live on the server and are tested there.
 */
export interface FakeTrade {
  clients: ClientDto[];
  roads: RoadDto[];
  cards: Array<Record<string, unknown>>;
  docs: DocumentDto[];
  handle: (method: string, path: string, q: URLSearchParams, body: Record<string, unknown>) => Response | null;
}

type Json = (status: number, body: unknown) => Response;
type Err = (status: number, code: string, message: string, details?: unknown) => Response;

export function fakeTrade(products: ProductDto[], json: Json, err: Err): FakeTrade {
  let n = 1;
  const client = (name: string, type: ClientDto['type'], over: Partial<ClientDto> = {}): ClientDto => ({
    id: `cl-${n}`, code: `C-202612.${n++}.1`, name, type, category: '', mobile: '01700000000', address: 'Dhaka', openingBalance: 0, creditLimit: 0,
    district: '', thana: '', marketer: '', roadId: null, note: '', active: true, bank: '', contactPerson: '', birthDate: '', balance: 0, entry: 'Demo',
    createdAt: new Date().toISOString(), ...over,
  });
  const roads: RoadDto[] = [{ id: 'road-1', name: 'Trunk Road' }];
  const clients = [
    client('Walton Distribution', 'supplier'),
    client('Hikvision BD', 'supplier'),
    client('Kasem', 'customer'),
    client('Rahim Store', 'customer', { creditLimit: 500000, balance: 120000, roadId: 'road-1' }),
  ];
  const cards: Array<Record<string, unknown>> = [];
  const listOptions: Array<Record<string, unknown>> = [];
  const docs: DocumentDto[] = [];

  const doc = (kind: string, clientName: string, qty: number, over: Partial<DocumentDto> = {}): DocumentDto => {
    const c = clients.find((x) => x.name === clientName);
    const p = products.find((x) => x.code === 'I126183')!;
    const price = kind.startsWith('purchase') ? p.purchasePrice : p.salesPrice;
    return {
      id: `doc-${n}`, kind, invoiceNo: `${kind}.${n++}`, date: '2026-01-10', time: '10:00', clientId: c?.id ?? null, clientCode: c?.code ?? '', clientName: c?.name ?? 'Cash',
      address: c?.address ?? '', mobile: c?.mobile ?? '', remarks: '', transport: 0, others: 0, discount: 0, cash: qty * price, total: qty * price, billingTotal: qty * price,
      net: qty * price, due: 0, status: kind.endsWith('order') ? 'Pending' : 'Complete', orderId: null, orderQty: 0, refId: null, employee: '', payMode: 'Cash',
      delivered: false, entry: 'Demo',
      lines: [{ productId: p.id, code: p.code, name: p.name, unit: 'Pcs', category: 'Shirt', qty, damageQty: 0, price, discount: 0, billingPrice: price, retailPrice: 0, wholesalePrice: 0, note: '' }],
      ...over,
    };
  };
  docs.push(
    doc('purchase-order', 'Walton Distribution', 5),
    doc('purchase', 'Walton Distribution', 10),
    doc('purchase', 'Hikvision BD', 3),
    doc('sale', 'Kasem', 2),
    doc('sale', '', 1),
    doc('sale', '', 1, { delivered: true }),
    doc('sales-order', 'Kasem', 2),
  );

  const page = <T,>(items: T[], q: URLSearchParams) => {
    const limit = Number(q.get('limit') ?? 20);
    const pg = Number(q.get('page') ?? 1);
    return json(200, { items: items.slice((pg - 1) * limit, pg * limit), total: items.length, page: pg, limit, pages: Math.max(1, Math.ceil(items.length / limit)) });
  };
  const has = (needle: string, ...hay: string[]) => hay.some((h) => h.toLowerCase().includes(needle.toLowerCase()));
  const invalid = (path: string, message: string) => err(400, 'validation_error', 'Some fields are not valid', [{ path, message }]);

  const handleClients = (method: string, path: string, q: URLSearchParams, body: Record<string, unknown>): Response | null => {
    if (path === '/clients' && method === 'GET') {
      let rows = clients.filter((c) => !q.get('search') || has(q.get('search')!, c.name, c.mobile, c.code));
      if (q.get('kind')) rows = rows.filter((c) => c.type !== (q.get('kind') === 'customer' ? 'supplier' : 'customer'));
      if (q.get('sort') === 'due') rows = rows.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance);
      return page(rows, q);
    }
    if (path === '/clients' && method === 'POST') {
      if (!String(body.name ?? '').trim()) return invalid('name', 'Client Name is required');
      const c = client(String(body.name), body.type as ClientDto['type'], { ...(body as Partial<ClientDto>), balance: Number(body.openingBalance ?? 0) });
      clients.unshift(c);
      return json(201, c);
    }
    if (path === '/settings/list-options') {
      if (method === 'GET') return json(200, listOptions);
      const option = { id: `opt-${n++}`, parent: '', ...body };
      listOptions.push(option);
      return json(201, option);
    }
    if (path === '/clients/next-code') return json(200, { invoiceNo: `C-202612.${n}.1` });
    if (path === '/clients/stats') return json(200, { customers: clients.filter((c) => c.type !== 'supplier').length, suppliers: clients.filter((c) => c.type !== 'customer').length });
    if (path === '/clients/roads' && method === 'GET') return json(200, roads);
    if (path === '/clients/roads' && method === 'POST') {
      const road = { id: `road-${n++}`, name: String(body.name) };
      roads.unshift(road);
      return json(201, road);
    }
    if (path === '/clients/cards/next-no') return json(200, { invoiceNo: `CD-202612.${cards.length + 1}.1` });
    if (path === '/clients/cards') {
      cards.push(body);
      return json(201, { id: `card-${n++}`, ...body });
    }
    const one = path.match(/^\/clients\/([^/]+)$/);
    if (one) {
      const c = clients.find((x) => x.id === one[1]);
      return c ? json(200, c) : err(404, 'not_found', 'Client not found');
    }
    return null;
  };

  const handleDocs = (method: string, path: string, q: URLSearchParams, body: Record<string, unknown>): Response | null => {
    const m = path.match(/^\/(purchases|sales)(?:\/([^/]+))?(?:\/(resume|deliver))?$/);
    if (!m) return null;
    const [, group, part, action] = m;
    const mine = docs.filter((d) => (group === 'sales') === d.kind.startsWith('sale'));
    if (part === 'next-invoice') return json(200, { invoiceNo: `NEXT-${docs.length + 1}` });
    if (part === 'summary') {
      const days = mine.filter((d) => d.status !== 'Hold').map((d) => ({ date: d.date, kind: d.kind, count: 1, net: d.net }));
      const sum = (kind: string) => days.filter((d) => d.kind === kind).reduce((a, d) => a + d.net, 0);
      if (group === 'purchases') return json(200, { totals: { purchase: sum('purchase'), purchaseReturn: sum('purchase-return') }, days, hours: [] });
      return json(200, {
        totals: { sale: sum('sale'), salesReturn: sum('sales-return') }, days, hours: [], pendingDeliveries: mine.filter((d) => d.kind === 'sale' && !d.delivered).length,
        topProducts: [], recent: { latest: [], highest: [] }, topCustomers: { month: [], year: [], all: [] }, categories: { today: [], week: [] },
      });
    }
    if (action) {
      const d = docs.find((x) => x.id === part);
      if (!d) return err(404, 'not_found', 'Sale not found');
      if (action === 'resume') docs.splice(docs.indexOf(d), 1);
      else d.delivered = true;
      return json(200, d);
    }
    if (method === 'GET' && part) {
      const d = mine.find((x) => x.id === part);
      return d ? json(200, d) : err(404, 'not_found', 'Document not found');
    }
    if (method === 'GET') {
      const status = q.get('status');
      const rows = mine.filter(
        (d) =>
          d.kind === q.get('kind') &&
          (status ? d.status === status : d.status !== 'Hold') &&
          (!q.get('delivered') || String(d.delivered) === q.get('delivered')) &&
          (!q.get('from') || d.date >= q.get('from')!) &&
          (!q.get('search') || has(q.get('search')!, d.invoiceNo, d.clientName, d.mobile)),
      );
      return page(rows, q);
    }
    const lines = body.lines as Array<{ productId: string; qty: number; damageQty: number; price: number; discount: number; billingPrice: number }>;
    const kind = String(body.kind);
    const c = clients.find((x) => x.id === body.clientId);
    const sums = documentTotals(kind.endsWith('return'), lines, body as never);
    const order = kind.endsWith('order');
    const cash = order ? 0 : Math.min(Number(body.cash), sums.net);
    const due = order ? 0 : sums.net - cash;
    if (kind === 'sale' && !body.hold && due > 0 && !c) return err(400, 'needs_customer', 'An amount left due needs a customer. Choose one, or settle the full amount');
    const saved = doc(kind, c?.name ?? '', 1, {
      ...sums, cash, due, remarks: String(body.remarks ?? ''), date: isoDate(), status: body.hold ? 'Hold' : order ? 'Pending' : 'Complete',
      lines: lines.map((l) => {
        const p = products.find((x) => x.id === l.productId)!;
        return { ...l, code: p.code, name: p.name, unit: 'Pcs', category: 'Shirt', retailPrice: 0, wholesalePrice: 0, note: '' };
      }),
    });
    if (method === 'PUT') {
      const at = docs.findIndex((x) => x.id === part);
      docs[at] = { ...saved, id: docs[at]!.id, invoiceNo: docs[at]!.invoiceNo };
      return json(200, docs[at]);
    }
    docs.unshift(saved);
    return json(201, saved);
  };

  return { clients, roads, cards, docs, handle: (...args) => handleClients(...args) ?? handleDocs(...args) };
}
