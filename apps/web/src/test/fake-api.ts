import type { BarcodeChangeDto, BranchInfoDto, DiscountDto, ImeiDto, ItemGroupDto, LabelDesignDto, ProductDto, ShopVisitDto, StockAuditDto, TransferDto } from '@easypos/shared';
import { vi } from 'vitest';
import { endSession } from '@/shared/api/session';
import { fakeTrade, type FakeTrade } from './fake-trade';

/**
 * A small in-memory stand-in for the API, for screen tests. It answers the same routes with the same shapes
 * (prices in poisha, `{ error: { code, message } }` for a failure). The real API is tested on its own, against PostgreSQL.
 */
export interface FakeApi {
  groups: ItemGroupDto[];
  products: ProductDto[];
  changes: BarcodeChangeDto[];
  transfers: TransferDto[];
  imeis: ImeiDto[];
  discounts: DiscountDto[];
  labelDesign: LabelDesignDto | null;
  shopVisits: ShopVisitDto[];
  stockAudits: StockAuditDto[];
  branchInfo: BranchInfoDto;
  calls: Array<{ method: string; path: string; body?: unknown }>;
  /** Make the next request to this path fail. */
  failNext: (pathPart: string, status?: number, code?: string, message?: string) => void;
  tokens: { access: string; refresh: string };
  trade: FakeTrade;
}

const month = new Date().toISOString().slice(0, 7).replace('-', '');
const json = (status: number, body: unknown) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const err = (status: number, code: string, message: string, details?: unknown) => json(status, { error: { code, message, details } });

const GROUPS: Array<[ItemGroupDto['kind'], string]> = [
  ['category', 'Perfume'], ['category', 'Shirt'], ['category', 'Food'], ['category', 'Electronics'], ['category', 'Accessories'], ['category', 'Photo'], ['category', 'Chemical'], ['category', 'Wire Cable'],
  ['department', 'Cosmetics'], ['department', 'Accessories'], ['department', 'Food'], ['department', 'Electronic device'], ['department', 'Stationery'],
  ['company', 'Apple'], ['company', 'Walton'], ['company', 'Intel'],
  ['unit', 'Pcs'], ['unit', 'Box'],
  ['supplier', 'ABC House'],
];

/** code, name, purchase, sales (taka), category, department, company, stock */
const ITEMS: Array<[string, string, number, number, string, string, string, number]> = [
  ['8904006307359', 'W/S B.Spray Bronze 120ml', 383, 531, 'Perfume', 'Cosmetics', 'Apple', 40],
  ['I126183', 'T Shirt Polo', 590, 1250, 'Shirt', 'Accessories', 'Apple', 12],
  ['I1218181', 'Walton Led Light', 50, 60, 'Accessories', 'Electronic device', 'Walton', 30],
  ['I1218177', 'cake', 400, 500, 'Food', 'Food', 'Apple', 8],
  ['I1218176', 'chocolate cake', 400, 680, 'Food', 'Food', 'Apple', 9],
  ['I2588018', 'Nagra-ADC', 80, 95, 'Electronics', 'Electronic device', 'Intel', -1],
  ['I126125', 'Photo Album IV', 150, 200, 'Photo', 'Stationery', 'Apple', -1],
  ['I2589418', 'A4Tech Keybord', 450, 520, 'Electronics', 'Electronic device', 'Intel', 0],
  ['I2650101', 'BSRM 10MM Ms road', 83, 90, 'Chemical', 'Food', 'Apple', 7730],
  ['I2650102', 'UTP Cable Per Meter', 32, 38, 'Wire Cable', 'Food', 'Apple', 1282],
];

export function installFakeApi(): FakeApi {
  let n = 1;
  const id = (p: string) => `${p}-${n++}`;
  const groups: ItemGroupDto[] = GROUPS.map(([kind, name]) => ({ id: id('g'), kind, name, parentId: null, createdAt: new Date().toISOString() }));
  const gid = (kind: string, name: string) => groups.find((g) => g.kind === kind && g.name === name)!.id;
  groups.push({ id: id('g'), kind: 'subcategory', name: 'Lycra', parentId: groups.find((g) => g.kind === 'category' && g.name === 'Shirt')!.id, createdAt: new Date().toISOString() });
  const flags = { active: true, expireDate: false, boxOrPack: false, warranty: false, nonCountStock: false, imei: false, yard: false, vehicle: false, color: false, imageUrl: '' };
  const products: ProductDto[] = ITEMS.map(([code, name, purchase, sales, category, department, company, stock]) => ({
    id: id('p'), code, name, description: '',
    categoryId: gid('category', category), departmentId: gid('department', department), companyId: gid('company', company), unitId: gid('unit', 'Pcs'), subcategoryId: null, supplierId: null,
    purchasePrice: purchase * 100, salesPrice: sales * 100, wholesalePrice: Math.round((purchase + sales) * 50),
    ...flags, stock, entry: 'Demo', createdAt: new Date().toISOString(),
  })).reverse();
  products.find((p) => p.code === 'I2589418')!.imei = true;
  const api: FakeApi = {
    groups, products, changes: [], transfers: [], imeis: [], discounts: [], labelDesign: null, shopVisits: [], stockAudits: [],
    branchInfo: { branchId: 'SH-RAHIM-STORE', name: 'Rahim Electronics', mobile: '', address: '', logoUrl: '' },
    calls: [],
    failNext: () => undefined,
    tokens: { access: 'access-1', refresh: 'refresh-token-number-one-for-tests' },
    trade: fakeTrade(products, json, err),
  };
  const phone = products.find((p) => p.code === 'I2589418')!;
  api.imeis = [
    { id: id('i'), serial: '5848784', productId: phone.id, itemCode: phone.code, isUsed: true, purchaseInvoice: 'PU-202610.163.1058.12', purchaseReturn: '', salesInvoice: 'SI-202610.340.1058.12', salesReturn: '', damageInvoice: '' },
    { id: id('i'), serial: '48548748', productId: phone.id, itemCode: phone.code, isUsed: false, purchaseInvoice: 'PU-202610.163.1058.12', purchaseReturn: '', salesInvoice: '', salesReturn: '', damageInvoice: '' },
    { id: id('i'), serial: '1111111', productId: phone.id, itemCode: phone.code, isUsed: false, purchaseInvoice: 'PU-209.161.18.12', purchaseReturn: '', salesInvoice: '', salesReturn: '', damageInvoice: '' },
  ];

  const failures: Array<{ part: string; status: number; code: string; message: string }> = [];
  api.failNext = (part, status = 500, code = 'internal', message = 'Something went wrong') => failures.push({ part, status, code, message });

  const page = <T,>(items: T[], q: URLSearchParams) => {
    const limit = Number(q.get('limit') ?? 20);
    const pg = Number(q.get('page') ?? 1);
    return { items: items.slice((pg - 1) * limit, pg * limit), total: items.length, page: pg, limit, pages: Math.max(1, Math.ceil(items.length / limit)) };
  };
  const nameOfGroup = (gidv: string) => groups.find((g) => g.id === gidv)?.name ?? '';
  const has = (hay: string, needle: string) => hay.toLowerCase().includes(needle.toLowerCase());

  const handle = (method: string, path: string, q: URLSearchParams, body: Record<string, unknown>): Response => {
    let m: RegExpMatchArray | null;

    // ---- auth ----
    if (path === '/auth/login' && method === 'POST') {
      if (body.shopCode === 'rahim-store' && body.password === 'a-long-test-password') return json(200, authBody());
      return err(401, 'invalid_credentials', 'Wrong shop code, email or password');
    }
    if (path === '/auth/register' && method === 'POST') {
      if (body.shopCode === 'taken-shop') return err(409, 'shop_code_taken', 'This shop code is already in use');
      return json(201, authBody());
    }
    if (path === '/auth/refresh' && method === 'POST') {
      if (body.refreshToken !== api.tokens.refresh) return err(401, 'invalid_refresh_token', 'Session not found');
      api.tokens = { access: `access-${n++}`, refresh: `refresh-token-number-${n}-for-tests-again` };
      return json(200, authBody());
    }
    if (path === '/auth/logout') return json(204, null);

    // ---- item groups ----
    if (path === '/item-groups' && method === 'GET') return json(200, [...groups].reverse().filter((g) => !q.get('kind') || g.kind === q.get('kind')));
    if (path === '/item-groups' && method === 'POST') {
      const name = String(body.name ?? '').trim();
      if (!name) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'name', message: 'Name is required' }]);
      if (groups.some((g) => g.kind === body.kind && g.parentId === ((body.parentId as string | null) ?? null) && g.name.toLowerCase() === name.toLowerCase())) return err(409, 'name_taken', `${name} already exists`);
      const g: ItemGroupDto = { id: id('g'), kind: body.kind as ItemGroupDto['kind'], name, parentId: (body.parentId as string | null) ?? null, createdAt: new Date().toISOString() };
      groups.push(g);
      return json(201, g);
    }
    if ((m = path.match(/^\/item-groups\/([^/]+)$/))) {
      const g = groups.find((x) => x.id === m![1]);
      if (!g) return err(404, 'not_found', 'Entry not found');
      if (method === 'PATCH') {
        const name = String(body.name ?? '').trim();
        if (groups.some((x) => x.id !== g.id && x.kind === g.kind && x.name.toLowerCase() === name.toLowerCase())) return err(409, 'name_taken', `${name} already exists`);
        g.name = name;
        return json(200, g);
      }
      if (method === 'DELETE') {
        if (products.some((p) => [p.categoryId, p.departmentId, p.companyId, p.unitId, p.subcategoryId, p.supplierId].includes(g.id))) return err(409, 'in_use', `${g.name} is used by items, so it cannot be deleted`);
        groups.splice(groups.indexOf(g), 1);
        return json(204, null);
      }
    }

    // ---- products ----
    if (path === '/products' && method === 'GET') {
      const search = q.get('search') ?? '';
      const wanted = (q.get('flags') ?? '').split(',').filter(Boolean) as Array<keyof typeof flags>;
      let rows = products.filter((p) => wanted.every((f) => p[f]));
      if (search) rows = rows.filter((p) => has(p.name, search) || has(p.code, search) || has(nameOfGroup(p.categoryId), search) || has(nameOfGroup(p.companyId), search) || has(nameOfGroup(p.supplierId ?? ''), search));
      if (q.get('sort') === 'stock') rows = [...rows].sort((a, b) => a.stock - b.stock);
      return json(200, page(rows, q));
    }
    if (path === '/products/next-code') return json(200, { code: 'I100001' });
    if (path === '/products/stats') return json(200, { products: products.length, categories: groups.filter((g) => g.kind === 'category').length });
    if (path === '/products/barcode-changes') {
      const search = q.get('search') ?? '';
      return json(200, page(api.changes.filter((c) => !search || has(c.itemName, search) || has(c.newCode, search)), q));
    }
    if ((m = path.match(/^\/products\/by-code\/(.+)$/))) {
      const p = products.find((x) => x.code.toLowerCase() === decodeURIComponent(m![1]!).toLowerCase());
      return p ? json(200, p) : err(404, 'not_found', 'Item not found');
    }
    if (path === '/products' && method === 'POST') {
      const name = String(body.name ?? '').trim();
      if (!name) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'name', message: 'Item Name is required' }]);
      if (products.some((p) => p.code.toLowerCase() === String(body.code).toLowerCase())) return err(409, 'code_taken', `The code ${String(body.code)} is already used by another item`);
      const p = { ...flags, ...body, id: id('p'), name, stock: 0, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as ProductDto;
      products.unshift(p);
      return json(201, p);
    }
    if ((m = path.match(/^\/products\/([^/]+)\/change-code$/)) && method === 'POST') {
      const p = products.find((x) => x.id === m![1]);
      if (!p) return err(404, 'not_found', 'Item not found');
      const newCode = String(body.newCode ?? '').trim();
      if (!newCode) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'newCode', message: 'Item Code/Barcode is required' }]);
      if (products.some((x) => x.code.toLowerCase() === newCode.toLowerCase())) return err(409, 'code_taken', `The code ${newCode} is already used by another item`);
      const first = api.changes.find((c) => c.productId === p.id)?.firstCode ?? p.code;
      const line: BarcodeChangeDto = { id: id('c'), productId: p.id, itemName: p.name, firstCode: first, previousCode: p.code, newCode, entryBy: 'Demo', branch: 'Rahim Electronics', createdAt: new Date().toISOString() };
      p.code = newCode;
      api.changes.unshift(line);
      return json(201, line);
    }
    if ((m = path.match(/^\/products\/([^/]+)$/))) {
      const p = products.find((x) => x.id === m![1]);
      if (!p) return err(404, 'not_found', 'Item not found');
      if (method === 'GET') return json(200, p);
      if (method === 'PATCH') {
        if (!String(body.name ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'name', message: 'Item Name is required' }]);
        Object.assign(p, body, { code: p.code });
        return json(200, p);
      }
    }

    // ---- transfers ----
    if (path === '/transfers/next-invoice') return json(200, { invoiceNo: `T-${month}.${api.transfers.length + 1}.1` });
    if (path === '/transfers' && method === 'POST') {
      const from = products.find((p) => p.id === body.fromProductId);
      const to = products.find((p) => p.id === body.toProductId);
      if (!from || !to) return err(404, 'not_found', 'Item not found');
      if (from === to) return err(400, 'same_item', 'Choose two different items');
      if (!(Number(body.outQty) > 0)) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'outQty', message: 'Too small' }]);
      from.stock -= Number(body.outQty);
      to.stock += Number(body.inQty);
      const t = { id: id('t'), invoiceNo: `T-${month}.${api.transfers.length + 1}.1`, date: new Date().toISOString().slice(0, 10), createdAt: new Date().toISOString(), ...body } as unknown as TransferDto;
      api.transfers.push(t);
      return json(201, t);
    }

    // ---- imeis ----
    if (path === '/imeis' && method === 'GET') {
      const search = q.get('search') ?? '';
      return json(200, page(api.imeis.filter((r) => !search || has(r.serial, search) || has(r.salesInvoice, search) || has(r.purchaseInvoice, search)), q));
    }
    if ((m = path.match(/^\/imeis\/([^/]+)$/)) && method === 'PATCH') {
      const r = api.imeis.find((x) => x.id === m![1]);
      if (!r) return err(404, 'not_found', 'IMEI not found');
      const serial = String(body.serial ?? '').trim();
      if (api.imeis.some((x) => x.id !== r.id && x.serial === serial)) return err(409, 'serial_taken', `The IMEI ${serial} already exists`);
      r.serial = serial;
      return json(200, r);
    }

    // ---- discounts and settings ----
    if (path === '/discounts/next-ref') return json(200, { invoiceNo: `DI-${month}.${api.discounts.length + 1}.1` });
    if (path === '/discounts' && method === 'POST') {
      const p = products.find((x) => x.id === body.productId);
      if (!p) return err(404, 'not_found', 'Item not found');
      const d: DiscountDto = {
        id: id('d'), refNo: `DI-${month}.${api.discounts.length + 1}.1`, fromDate: String(body.fromDate), toDate: String(body.toDate), type: 'item', productId: p.id,
        percent: Number(body.percent), amount: Math.round((p.salesPrice * Number(body.percent)) / 100), createdAt: new Date().toISOString(),
      };
      api.discounts.unshift(d);
      return json(201, d);
    }
    if (path === '/settings/label-design') {
      if (method === 'PUT') {
        api.labelDesign = body as unknown as LabelDesignDto;
        return json(200, api.labelDesign);
      }
      return json(200, api.labelDesign ?? { lines: { department: false, branch: true, name: true, price: true, footer: false }, fontSize: { department: 6, branch: 12, name: 12, price: 10, code: 8, footer: 10 }, branchName: 'Rahim Electronics' });
    }
    // ---- shop visits ----
    if (path === '/shop-visits' && method === 'GET') return json(200, page([...api.shopVisits].reverse(), q));
    if (path === '/shop-visits' && method === 'POST') {
      if (!String(body.name ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'name', message: 'Client / Shop Name is required' }]);
      const v = { ...body, id: id('sv'), entry: 'Demo', createdAt: new Date().toISOString() } as unknown as ShopVisitDto;
      api.shopVisits.push(v);
      return json(201, v);
    }
    if ((m = path.match(/^\/shop-visits\/([^/]+)$/))) {
      const v = api.shopVisits.find((x) => x.id === m![1]);
      if (!v) return err(404, 'not_found', 'Shop visit not found');
      if (method === 'PATCH') {
        Object.assign(v, body);
        return json(200, v);
      }
      if (method === 'DELETE') {
        api.shopVisits.splice(api.shopVisits.indexOf(v), 1);
        return json(204, null);
      }
    }

    // ---- stock audits ----
    if (path === '/stock-audits' && method === 'GET') return json(200, page([...api.stockAudits].filter((a) => !q.get('date') || a.date === q.get('date')).reverse(), q));
    if (path === '/stock-audits' && method === 'POST') {
      const p = products.find((x) => x.id === body.productId);
      if (!p) return err(404, 'not_found', 'Item not found');
      const there = api.stockAudits.find((a) => a.date === body.date && a.productId === p.id);
      const physical = Number(body.physical);
      if (there) {
        there.physical = physical;
        there.difference = physical - there.stock;
        return json(201, there);
      }
      const a: StockAuditDto = { id: id('sa'), date: String(body.date), productId: p.id, itemCode: p.code, itemName: p.name, stock: p.stock, physical, difference: physical - p.stock, entry: 'Demo', createdAt: new Date().toISOString() };
      api.stockAudits.push(a);
      return json(201, a);
    }
    if ((m = path.match(/^\/stock-audits\/([^/]+)$/))) {
      const a = api.stockAudits.find((x) => x.id === m![1]);
      if (!a) return err(404, 'not_found', 'Stock audit line not found');
      if (method === 'PATCH') {
        a.physical = Number(body.physical);
        a.difference = a.physical - a.stock;
        return json(200, a);
      }
      if (method === 'DELETE') {
        api.stockAudits.splice(api.stockAudits.indexOf(a), 1);
        return json(204, null);
      }
    }

    // ---- branch info ----
    if (path === '/settings/branch-info') {
      if (method === 'PUT') {
        api.branchInfo = { ...api.branchInfo, ...body } as typeof api.branchInfo;
        return json(200, api.branchInfo);
      }
      return json(200, api.branchInfo);
    }

    if (path === '/files/images') return json(201, { url: `https://test.public.blob.vercel-storage.com/shops/t1/${n++}.png` });
    const traded = api.trade.handle(method, path, q, body);
    if (traded) return traded;
    return err(404, 'route_not_found', `No such route ${method} ${path}`);
  };

  const authBody = () => ({
    user: { id: 'u1', name: 'Rahim', email: 'rahim@example.com', role: 'owner', status: 'active', createdAt: new Date().toISOString() },
    tenant: { id: 't1', code: 'rahim-store', name: 'Rahim Electronics', status: 'active', createdAt: new Date().toISOString() },
    accessToken: api.tokens.access,
    refreshToken: api.tokens.refresh,
    expiresIn: 900,
  });

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost');
      const path = url.pathname.replace(/^\/api/, '');
      const method = init?.method ?? 'GET';
      const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {};
      api.calls.push({ method, path, body });
      const failure = failures.findIndex((f) => path.includes(f.part));
      if (failure >= 0) {
        const f = failures.splice(failure, 1)[0]!;
        return err(f.status, f.code, f.message);
      }
      return handle(method, path, url.searchParams, body);
    }),
  );
  return api;
}

/** Forget any session between tests. */
export const clearSession = () => endSession();
