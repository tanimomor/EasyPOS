import type {
  AccountItemDto,
  AssetDisposalDto,
  AssetDto,
  AssetMaintenanceDto,
  BankDto,
  BillingDto,
  BillingLineOutDto,
  BillItemDto,
  BillSettingDto,
  CollectDto,
  AttendanceDto,
  CylinderSetupDto,
  CylinderTestDto,
  DowntimeDto,
  DriverDto,
  HonorariumDto,
  SalaryPaymentDto,
  SalarySettingDto,
  ServiceExpenseDto,
  SrCommissionDto,
  VehicleDto,
  WagesItemDto,
  CouponDto,
  GiftCardDto,
  BankEntryDto,
  BarcodeChangeDto,
  BranchInfoDto,
  CashAdjustmentDto,
  CashTransferDto,
  CheckEntryDto,
  DiscountDto,
  ImeiDto,
  InstallmentDto,
  ProjectSettingsDto,
  SoftwareUpdateDto,
  ItemGroupDto,
  MbEntryDto,
  MbPersonDto,
  MbServiceDto,
  MbSettingsDto,
  ItemWiseDto,
  LabelDesignDto,
  NoteDto,
  OtherBillDto,
  ClientMoneyDto,
  PendingCheckDto,
  ProductDto,
  ReminderDto,
  ShopVisitDto,
  StockAuditDto,
  TargetDto,
  TaskDto,
  TicketDto,
  TransferDto,
  WarrantyDto,
  UtilityDocDto,
  UtilityDocLineOutDto,
  VoucherDto,
  VoucherLineOutDto,
} from '@easypos/shared';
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
  clientPayments: ClientMoneyDto[];
  clientReceives: ClientMoneyDto[];
  notes: NoteDto[];
  tasks: TaskDto[];
  reminders: ReminderDto[];
  tickets: TicketDto[];
  stockAudits: StockAuditDto[];
  branchInfo: BranchInfoDto;
  projectSettings: ProjectSettingsDto;
  softwareUpdates: SoftwareUpdateDto[];
  banks: BankDto[];
  bankEntries: BankEntryDto[];
  pendingChecks: PendingCheckDto[];
  checkEntries: CheckEntryDto[];
  assets: AssetDto[];
  assetMaintenance: AssetMaintenanceDto[];
  assetDisposals: AssetDisposalDto[];
  accountItems: AccountItemDto[];
  vouchers: VoucherDto[];
  itemWise: ItemWiseDto[];
  otherBills: OtherBillDto[];
  cashTransfers: CashTransferDto[];
  cashAdjustments: CashAdjustmentDto[];
  utilityDocs: UtilityDocDto[];
  coupons: CouponDto[];
  giftCards: GiftCardDto[];
  targets: TargetDto[];
  installments: InstallmentDto[];
  warranties: WarrantyDto[];
  billItems: BillItemDto[];
  billings: BillingDto[];
  billSettings: BillSettingDto[];
  vehicles: VehicleDto[];
  drivers: DriverDto[];
  vehicleCollections: CollectDto[];
  vehicleExpenses: ServiceExpenseDto[];
  vehicleDowntimes: DowntimeDto[];
  mbServices: MbServiceDto[];
  mbEntries: MbEntryDto[];
  mbPeople: MbPersonDto[];
  mbSettings: MbSettingsDto;
  cylinderSetup: CylinderSetupDto | null;
  cylinderTests: CylinderTestDto[];
  /** Only ever looked up by id, for the salary and honorarium screens below; nothing lists it over the API yet. */
  employees: Array<{ id: string; name: string; mobile: string; address: string }>;
  salarySettings: SalarySettingDto[];
  salaryPayments: SalaryPaymentDto[];
  attendance: AttendanceDto[];
  wagesItems: WagesItemDto[];
  honoraria: HonorariumDto[];
  srCommissions: SrCommissionDto[];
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
    groups, products, changes: [], transfers: [], imeis: [], discounts: [], labelDesign: null, shopVisits: [], clientPayments: [], clientReceives: [], notes: [], tasks: [], reminders: [], tickets: [], stockAudits: [],
    branchInfo: { branchId: 'SH-RAHIM-STORE', name: 'Rahim Electronics', mobile: '', address: '', logoUrl: '' },
    projectSettings: {
      dealerMode: false, lossSales: false, changeActiveStatus: true, requireMobileNumber: false, smsAfterSave: false, autoFocusItemField: false,
      billingPrice: true, mobileScanner: true, shareInvoicesAcrossUsers: true, manualStockManage: false, priceCalculation: true, govTax: false,
      salesReturnInSales: true, itemImageOnSalesEntry: true, itemQuantityAutoSumOff: false, expenseGroupShowInExpense: false,
      trackWorkOutsideWorkingHours: true, openingTime: '10:00 AM', closingTime: '08:00 PM',
    },
    softwareUpdates: [
      { id: 'su1', number: 1, priority: 'High', title: 'Items, Clients, Purchase and Sales', body: 'The first screens.', read: false, publishedAt: '2026-12-07T18:06:25.000Z' },
      { id: 'su2', number: 2, priority: 'Normal', title: 'Dashboard and reports', body: 'A Dashboard and ten reports.', read: false, publishedAt: '2026-12-07T22:00:14.000Z' },
    ],
    banks: [], bankEntries: [], pendingChecks: [], checkEntries: [], assets: [], assetMaintenance: [], assetDisposals: [],
    accountItems: [], vouchers: [], itemWise: [], otherBills: [], cashTransfers: [], cashAdjustments: [], utilityDocs: [], coupons: [], giftCards: [], targets: [], installments: [], warranties: [], billItems: [], billings: [], billSettings: [], vehicles: [], drivers: [], vehicleCollections: [], vehicleExpenses: [], vehicleDowntimes: [],
    mbServices: [], mbEntries: [], mbPeople: [], mbSettings: { handCashOpening: 0, handCashDate: '' },
    cylinderSetup: null, cylinderTests: [],
    employees: [], salarySettings: [], salaryPayments: [], attendance: [], wagesItems: [], honoraria: [], srCommissions: [],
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
    // ---- client payments / receives ----
    if ((m = path.match(/^\/(client-payments|client-receives)$/))) {
      const list = m[1] === 'client-payments' ? api.clientPayments : api.clientReceives;
      const prefix = m[1] === 'client-payments' ? 'CP' : 'CR';
      if (method === 'GET') return json(200, page(list.slice().reverse(), q));
      if (method === 'POST') {
        const v = { payMode: 'Cash', discount: 0, remarks: '', sms: false, ...body, id: id('cm'), invoiceNo: `${prefix}-${month}.${list.length + 1}`, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as ClientMoneyDto;
        list.push(v);
        return json(201, v);
      }
    }
    if ((m = path.match(/^\/(client-payments|client-receives)\/next-invoice$/))) return json(200, { invoiceNo: `${m[1] === 'client-payments' ? 'CP' : 'CR'}-${month}.1` });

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

    // ---- notes ----
    if (path === '/notes' && method === 'GET') return json(200, page(api.notes.slice().reverse(), q));
    if (path === '/notes' && method === 'POST') {
      if (!String(body.title ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'title', message: 'Title is required' }]);
      const note = { body: '', pinned: false, archived: false, trashed: false, ...body, id: id('nt'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as unknown as NoteDto;
      api.notes.push(note);
      return json(201, note);
    }
    if ((m = path.match(/^\/notes\/([^/]+)$/))) {
      const note = api.notes.find((x) => x.id === m![1]);
      if (!note) return err(404, 'not_found', 'Note not found');
      if (method === 'PATCH') {
        Object.assign(note, body, { updatedAt: new Date().toISOString() });
        return json(200, note);
      }
      if (method === 'DELETE') {
        api.notes.splice(api.notes.indexOf(note), 1);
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

    // ---- project settings ----
    if (path === '/settings/project-settings') {
      if (method === 'PUT') {
        api.projectSettings = { ...api.projectSettings, ...body } as typeof api.projectSettings;
        return json(200, api.projectSettings);
      }
      return json(200, api.projectSettings);
    }

    // ---- banks ----
    const bankBalanceOf = (bank: BankDto) => api.bankEntries.filter((e) => e.bankId === bank.id).reduce((a, e) => (e.direction === 'receive' ? a + e.amount : a - e.amount), bank.opening);
    if (path === '/banks' && method === 'GET') return json(200, page(api.banks.map((b) => ({ ...b, balance: bankBalanceOf(b) })), q));
    if (path === '/banks' && method === 'POST') {
      if (!String(body.accountName ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'accountName', message: 'Account Name is required' }]);
      const b = { type: 'Bank/Card', group: '', address: '', knownPerson: '', designation: '', mobile: '', opening: 0, isDefault: false, active: true, ...body, id: id('bk'), balance: Number(body.opening) || 0, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as BankDto;
      api.banks.push(b);
      return json(201, b);
    }
    if ((m = path.match(/^\/banks\/([^/]+)$/)) && method === 'PATCH') {
      const b = api.banks.find((x) => x.id === m![1]);
      if (!b) return err(404, 'not_found', 'Bank account not found');
      Object.assign(b, body);
      return json(200, { ...b, balance: bankBalanceOf(b) });
    }
    if ((m = path.match(/^\/bank-(receives|payments|charges)$/))) {
      const direction = { receives: 'receive', payments: 'payment', charges: 'charge' }[m[1]!]!;
      if (method === 'GET') return json(200, page(api.bankEntries.filter((e) => e.direction === direction).slice().reverse(), q));
      if (method === 'POST') {
        const bank = api.banks.find((x) => x.id === body.bankId);
        if (!bank) return err(404, 'not_found', 'Bank account not found');
        if (!(Number(body.amount) > 0)) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'amount', message: 'Amount must be more than zero' }]);
        const e = { ...body, id: id('be'), direction, invoiceNo: `B${m[1]![0]!.toUpperCase()}-${n}`, bankName: bank.accountName, accountNo: bank.accountNo, address: bank.address, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as BankEntryDto;
        api.bankEntries.push(e);
        return json(201, e);
      }
    }

    // ---- pending checks and check vouchers ----
    if (path === '/pending-checks' && method === 'GET') return json(200, page(api.pendingChecks.slice().reverse(), q));
    if (path === '/pending-checks' && method === 'POST') {
      const p = { ...body, id: id('pc'), voucher: `PCE-${api.pendingChecks.length + 1}`, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as PendingCheckDto;
      api.pendingChecks.push(p);
      return json(201, p);
    }
    if ((m = path.match(/^\/pending-checks\/([^/]+)$/))) {
      const p = api.pendingChecks.find((x) => x.id === m![1]);
      if (!p) return err(404, 'not_found', 'Pending check not found');
      if (method === 'PATCH') {
        Object.assign(p, body);
        return json(200, p);
      }
      if (method === 'DELETE') {
        api.pendingChecks.splice(api.pendingChecks.indexOf(p), 1);
        return json(204, null);
      }
    }
    if ((m = path.match(/^\/check-(receives|payments)$/))) {
      const direction = m[1] === 'receives' ? 'receive' : 'payment';
      if (method === 'GET') return json(200, page(api.checkEntries.filter((e) => e.direction === direction).slice().reverse(), q));
      if (method === 'POST') {
        const matching = api.pendingChecks.find((c) => c.checkNo === body.checkNo && c.type === (direction === 'receive' ? 'Receive' : 'Send'));
        const bank = body.bankId ? api.banks.find((x) => x.id === body.bankId) : undefined;
        const e = { ...body, id: id('ce'), direction, voucher: `${direction === 'receive' ? 'PCR' : 'PCP'}-${n}`, balance: matching?.amount ?? 0, bankName: bank?.accountName ?? '', entry: 'Demo', createdAt: new Date().toISOString() } as unknown as CheckEntryDto;
        api.checkEntries.push(e);
        return json(201, e);
      }
    }
    if ((m = path.match(/^\/check-(receives|payments)\/([^/]+)$/)) && method === 'PATCH') {
      const e = api.checkEntries.find((x) => x.id === m![2]);
      if (!e) return err(404, 'not_found', 'Voucher not found');
      Object.assign(e, body);
      return json(200, e);
    }

    // ---- assets ----
    if (path === '/assets' && method === 'GET') return json(200, page(api.assets.slice().reverse(), q));
    if (path === '/assets' && method === 'POST') {
      const seq = api.assets.length + 1;
      const a = { depreciation: 0, salvage: 0, qty: 1, ...body, id: id('as'), code: `AST-${String(seq).padStart(4, '0')}`, invoice: `ASP-${month}.${seq}.1`, status: 'Active', entry: 'Demo', createdAt: new Date().toISOString() } as unknown as AssetDto;
      api.assets.push(a);
      return json(201, a);
    }
    if ((m = path.match(/^\/assets\/([^/]+)$/)) && method === 'PATCH') {
      const a = api.assets.find((x) => x.id === m![1]);
      if (!a) return err(404, 'not_found', 'Asset not found');
      Object.assign(a, body);
      return json(200, a);
    }
    if (path === '/assets/maintenance' && method === 'GET') return json(200, page(api.assetMaintenance.slice().reverse(), q));
    if (path === '/assets/maintenance' && method === 'POST') {
      const asset = api.assets.find((x) => x.id === body.assetId);
      if (!asset) return err(404, 'not_found', 'Asset not found');
      const mt = { ...body, id: id('am'), invoice: `AM-${month}.${api.assetMaintenance.length + 1}.1`, assetCode: asset.code, assetName: asset.name, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as AssetMaintenanceDto;
      api.assetMaintenance.push(mt);
      return json(201, mt);
    }
    if ((m = path.match(/^\/assets\/maintenance\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.assetMaintenance.findIndex((x) => x.id === m![1]);
      if (i < 0) return err(404, 'not_found', 'Maintenance entry not found');
      api.assetMaintenance.splice(i, 1);
      return json(204, null);
    }
    if (path === '/assets/disposals' && method === 'GET') return json(200, page(api.assetDisposals.slice().reverse(), q));
    if (path === '/assets/disposals' && method === 'POST') {
      const asset = api.assets.find((x) => x.id === body.assetId);
      if (!asset) return err(404, 'not_found', 'Asset not found');
      if (asset.status !== 'Active') return err(409, 'already_disposed', `${asset.name} was already disposed`);
      const bookValue = 0;
      const d = { ...body, id: id('ad'), invoice: `AD-${month}.${api.assetDisposals.length + 1}.1`, assetCode: asset.code, assetName: asset.name, bookValue, gain: Number(body.amount) - bookValue, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as AssetDisposalDto;
      api.assetDisposals.push(d);
      asset.status = d.type;
      return json(201, d);
    }

    // ---- account items ----
    if (path === '/account-items' && method === 'GET') return json(200, page(api.accountItems.slice().reverse(), q));
    if (path === '/account-items' && method === 'POST') {
      if (!String(body.name ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'name', message: 'Item Name is required' }]);
      const item = { opening: 0, amount: 0, group: '', remindDays: '', active: true, auto: false, ...body, id: id('ai'), itemId: api.accountItems.length + 1, createdAt: new Date().toISOString() } as unknown as AccountItemDto;
      api.accountItems.push(item);
      return json(201, item);
    }
    if ((m = path.match(/^\/account-items\/([^/]+)$/))) {
      const x = api.accountItems.find((r) => r.id === m![1]);
      if (!x) return err(404, 'not_found', 'Account item not found');
      if (method === 'PATCH') {
        Object.assign(x, body);
        return json(200, x);
      }
      if (method === 'DELETE') {
        api.accountItems.splice(api.accountItems.indexOf(x), 1);
        return json(204, null);
      }
    }

    // ---- income / expense vouchers ----
    const voucherLinesOf = (lines: Array<{ name: string; qty: number; price: number }>): VoucherLineOutDto[] => lines.map((l) => ({ ...l, amount: l.qty * l.price }));
    if ((m = path.match(/^\/account-(incomes|expenses)$/))) {
      const direction = m[1] === 'incomes' ? 'income' : 'expense';
      if (method === 'GET') return json(200, page(api.vouchers.filter((v) => v.direction === direction).slice().reverse(), q));
      if (method === 'POST') {
        const lines = voucherLinesOf((body.lines as Array<{ name: string; qty: number; price: number }>) ?? []);
        if (lines.length === 0) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'lines', message: 'Add at least one item' }]);
        const total = lines.reduce((a, l) => a + l.amount, 0);
        const v = { bankName: '', note: '', cash: 0, ...body, id: id('vo'), direction, invoice: `${direction === 'income' ? 'IN' : 'E'}-${month}.${api.vouchers.length + 1}`, lines, total, itemNames: lines.map((l) => l.name).join(', '), entry: 'Demo', createdAt: new Date().toISOString() } as unknown as VoucherDto;
        api.vouchers.push(v);
        return json(201, v);
      }
    }
    if ((m = path.match(/^\/account-(incomes|expenses)\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.vouchers.findIndex((v) => v.id === m![2]);
      if (i < 0) return err(404, 'not_found', 'Voucher not found');
      api.vouchers.splice(i, 1);
      return json(204, null);
    }

    // ---- item wise income / expense ----
    if ((m = path.match(/^\/item-wise-(incomes|expenses)$/))) {
      const direction = m[1] === 'incomes' ? 'income' : 'expense';
      if (method === 'GET') return json(200, page(api.itemWise.filter((v) => v.direction === direction).slice().reverse(), q));
      if (method === 'POST') {
        if (!String(body.clientName ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'clientName', message: 'Search Client is required' }]);
        const w = { address: '', mobile: '', itemCode: '', itemName: '', discount: 0, profit: false, remarks: '', ...body, id: id('iw'), direction, invoice: `${direction === 'income' ? 'I-IN' : 'I-EX'}-${month}.${api.itemWise.length + 1}`, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as ItemWiseDto;
        api.itemWise.push(w);
        return json(201, w);
      }
    }
    if ((m = path.match(/^\/item-wise-(incomes|expenses)\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.itemWise.findIndex((v) => v.id === m![2]);
      if (i < 0) return err(404, 'not_found', 'Entry not found');
      api.itemWise.splice(i, 1);
      return json(204, null);
    }

    // ---- other bills ----
    if (path === '/other-bills' && method === 'GET') return json(200, page(api.otherBills.slice().reverse(), q));
    if (path === '/other-bills' && method === 'POST') {
      const lines = voucherLinesOf((body.lines as Array<{ name: string; qty: number; price: number }>) ?? []);
      if (lines.length === 0) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'lines', message: 'Add at least one item' }]);
      const total = lines.reduce((a, l) => a + l.amount, 0);
      const cash = Number(body.cash) || 0;
      const b = { address: '', mobile: '', remarks: '', ...body, id: id('ob'), invoice: `OB-${month}.${api.otherBills.length + 1}`, lines, total, cash, due: Math.max(0, total - cash), entry: 'Demo', createdAt: new Date().toISOString() } as unknown as OtherBillDto;
      api.otherBills.push(b);
      return json(201, b);
    }

    // ---- cash transfers and adjustments ----
    if (path === '/cash-transfers' && method === 'GET') return json(200, page(api.cashTransfers.slice().reverse(), q));
    if (path === '/cash-transfers' && method === 'POST') {
      if (body.fromBranch === body.toBranch) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'toBranch', message: 'From Branch and To Branch must be different' }]);
      const ct = { ...body, id: id('ct'), invoice: `CT-${month}.${api.cashTransfers.length + 1}`, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as CashTransferDto;
      api.cashTransfers.push(ct);
      return json(201, ct);
    }
    if ((m = path.match(/^\/cash-transfers\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.cashTransfers.findIndex((v) => v.id === m![1]);
      if (i < 0) return err(404, 'not_found', 'Cash transfer not found');
      api.cashTransfers.splice(i, 1);
      return json(204, null);
    }
    if (path === '/cash-adjustments' && method === 'GET') return json(200, page(api.cashAdjustments.slice().reverse(), q));
    if (path === '/cash-adjustments' && method === 'POST') {
      if (!(Number(body.short) > 0 || Number(body.excess) > 0)) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'short', message: 'Give a Cash Short Amount or a Cash Excess Amount' }]);
      const ca = { short: 0, excess: 0, employeeId: null, ...body, id: id('ca'), invoice: `CA-${month}.${api.cashAdjustments.length + 1}`, employeeName: '', branchId: api.branchInfo.branchId, branchName: api.branchInfo.name, createdAt: new Date().toISOString() } as unknown as CashAdjustmentDto;
      api.cashAdjustments.push(ca);
      return json(201, ca);
    }
    if ((m = path.match(/^\/cash-adjustments\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.cashAdjustments.findIndex((v) => v.id === m![1]);
      if (i < 0) return err(404, 'not_found', 'Cash adjustment not found');
      api.cashAdjustments.splice(i, 1);
      return json(204, null);
    }

    // ---- utility documents (transfer, quotation, chalan, damage) ----
    if ((m = path.match(/^\/(transfer-docs|quotations|chalans|damages)$/))) {
      const kind = ({ 'transfer-docs': 'transfer', quotations: 'quotation', chalans: 'chalan', damages: 'damage' } as Record<string, string>)[m[1]!]!;
      if (method === 'GET') return json(200, page(api.utilityDocs.filter((d) => d.kind === kind).slice().reverse(), q));
      if (method === 'POST') {
        const rawLines = (body.lines as Array<{ itemId: string; qty: number; damageQty?: number; price?: number; note?: string }>) ?? [];
        if (rawLines.length === 0) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'lines', message: 'Add at least one item' }]);
        const lines: UtilityDocLineOutDto[] = [];
        for (const l of rawLines) {
          const p = products.find((x) => x.id === l.itemId);
          if (!p) return err(404, 'not_found', 'Item not found');
          const qty = Number(l.qty) || 1;
          const price = Number(l.price) || 0;
          lines.push({ itemId: p.id, itemCode: p.code, name: p.name, unit: 'Pcs', qty, damageQty: Number(l.damageQty) || 0, price, note: l.note ?? '', amount: qty * price });
        }
        const total = lines.reduce((a, l) => a + l.amount, 0);
        const discountPct = (body.discountPct as number | null | undefined) ?? null;
        const discountAmt = discountPct !== null ? Math.round((total * discountPct) / 100) : Number(body.discountAmt) || 0;
        const transport = Number(body.transport) || 0;
        const others = Number(body.others) || 0;
        const net = Math.max(0, total + transport + others - discountAmt);
        const cash = body.cashAuto ? net : Number(body.cash) || 0;
        const d = { fromBranch: '', toBranch: '', clientCode: '', clientName: 'Cash', mobile: '', address: '', damageType: '', remarks: '', cashAuto: false, ...body, id: id('ud'), kind, invoice: `${{ transfer: 'TR', quotation: 'Q', chalan: 'CH', damage: 'DM' }[kind]}-${month}.${api.utilityDocs.filter((x) => x.kind === kind).length + 1}`, transport, others, discountPct, discountAmt, cash, total, net, due: net - cash, itemCount: lines.length, totalQty: lines.reduce((a, l) => a + l.qty, 0), lines, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as UtilityDocDto;
        api.utilityDocs.push(d);
        return json(201, d);
      }
    }
    if ((m = path.match(/^\/(transfer-docs|quotations|chalans|damages)\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.utilityDocs.findIndex((x) => x.id === m![2]);
      if (i < 0) return err(404, 'not_found', 'Document not found');
      api.utilityDocs.splice(i, 1);
      return json(204, null);
    }

    // ---- coupons and gift cards ----
    if (path === '/coupons' && method === 'GET') return json(200, page(api.coupons.slice().reverse(), q));
    if (path === '/coupons' && method === 'POST') {
      if (api.coupons.some((c) => c.code === body.code)) return err(409, 'code_taken', `The code ${String(body.code)} is already used by another coupon`);
      const c = { usageLimit: null, description: '', active: true, ...body, id: id('cp'), used: 0, createdAt: new Date().toISOString() } as unknown as CouponDto;
      api.coupons.push(c);
      return json(201, c);
    }
    if ((m = path.match(/^\/coupons\/([^/]+)$/)) && method === 'PATCH') {
      const c = api.coupons.find((x) => x.id === m![1]);
      if (!c) return err(404, 'not_found', 'Coupon not found');
      Object.assign(c, body);
      return json(200, c);
    }
    if (path === '/gift-cards' && method === 'GET') return json(200, page(api.giftCards.slice().reverse(), q));
    if (path === '/gift-cards' && method === 'POST') {
      if (api.giftCards.some((g) => g.cardNo === body.cardNo)) return err(409, 'card_no_taken', `The gift card ${String(body.cardNo)} already exists`);
      const g = { active: true, ...body, id: id('gc'), createdAt: new Date().toISOString() } as unknown as GiftCardDto;
      api.giftCards.push(g);
      return json(201, g);
    }
    if ((m = path.match(/^\/gift-cards\/([^/]+)$/)) && method === 'PATCH') {
      const g = api.giftCards.find((x) => x.id === m![1]);
      if (!g) return err(404, 'not_found', 'Gift card not found');
      Object.assign(g, body);
      return json(200, g);
    }

    // ---- targets ----
    if (path === '/targets' && method === 'GET') return json(200, page(api.targets.slice().reverse(), q));
    if (path === '/targets' && method === 'POST') {
      const tg = { refCode: '', achieved: 0, ...body, id: id('tg'), createdAt: new Date().toISOString() } as unknown as TargetDto;
      api.targets.push(tg);
      return json(201, tg);
    }
    if ((m = path.match(/^\/targets\/([^/]+)$/)) && method === 'PATCH') {
      const tg = api.targets.find((x) => x.id === m![1]);
      if (!tg) return err(404, 'not_found', 'Target not found');
      Object.assign(tg, body);
      return json(200, tg);
    }

    // ---- installments ----
    if (path === '/installments' && method === 'GET') return json(200, page(api.installments.slice().reverse(), q));
    if (path === '/installments' && method === 'POST') {
      const total = Number(body.total) || 0;
      const down = Number(body.down) || 0;
      const inst = { clientName: '', mobile: '', total, down, paid: 0, reminder: false, complete: false, endedBy: '', endedDate: '', ...body, id: id('in'), installmentId: `INST-${month}.${api.installments.length + 1}.1`, remaining: Math.max(0, total - down), createdAt: new Date().toISOString() } as unknown as InstallmentDto;
      api.installments.push(inst);
      return json(201, inst);
    }
    if ((m = path.match(/^\/installments\/([^/]+)$/)) && method === 'PATCH') {
      const inst = api.installments.find((x) => x.id === m![1]);
      if (!inst) return err(404, 'not_found', 'Installment not found');
      Object.assign(inst, body);
      inst.remaining = Math.max(0, inst.total - inst.down);
      return json(200, inst);
    }

    // ---- warranties ----
    if (path === '/warranties' && method === 'GET') return json(200, page(api.warranties.filter((w) => !q.get('status') || w.status === q.get('status')).slice().reverse(), q));
    if (path === '/warranties' && method === 'POST') {
      const items = (body.items as Array<{ productId: string; serial: string; problem?: string }>) ?? [];
      if (items.length === 0) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'items', message: 'Add at least one product' }]);
      const wid = `W-${month}.${new Set(api.warranties.map((w) => w.wid)).size + 1}`;
      const rows: WarrantyDto[] = [];
      for (const i of items) {
        const p = products.find((x) => x.id === i.productId);
        if (!p) return err(404, 'not_found', 'Item not found');
        const row = { clientCode: '', customer: 'Cash', mobile: '', address: '', total: 0, paid: 0, ...body, id: id('wr'), wid, date: new Date().toISOString().slice(0, 10), itemCode: p.code, item: p.name, serial: i.serial, problem: i.problem ?? '', newSerial: '', status: 'Pending', supplier: '', supplierMobile: '', supplierAddress: '', transport: '', sentDate: '', returnDate: '', returnStatus: '', supplierCost: 0, deliveredDate: '', createdAt: new Date().toISOString() } as unknown as WarrantyDto;
        api.warranties.push(row);
        rows.push(row);
      }
      return json(201, rows);
    }
    if ((m = path.match(/^\/warranties\/([^/]+)$/)) && method === 'PATCH') {
      const w = api.warranties.find((x) => x.id === m![1]);
      if (!w) return err(404, 'not_found', 'Warranty not found');
      Object.assign(w, body);
      return json(200, w);
    }

    // ---- bill items, billing, bill settings ----
    if (path === '/bill-items' && method === 'GET') return json(200, page(api.billItems.slice().reverse(), q));
    if (path === '/bill-items' && method === 'POST') {
      const bi = { description: '', active: true, ...body, id: id('bi'), code: `GBI${String(api.billItems.length + 1).padStart(5, '0')}`, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as BillItemDto;
      api.billItems.push(bi);
      return json(201, bi);
    }
    if ((m = path.match(/^\/bill-items\/([^/]+)$/)) && method === 'PATCH') {
      const bi = api.billItems.find((x) => x.id === m![1]);
      if (!bi) return err(404, 'not_found', 'Bill item not found');
      Object.assign(bi, body);
      return json(200, bi);
    }
    if (path === '/billings' && method === 'GET') return json(200, page(api.billings.slice().reverse(), q));
    if (path === '/billings' && method === 'POST') {
      const rawLines = (body.lines as Array<{ billItemId: string; qty: number; price: number }>) ?? [];
      if (rawLines.length === 0) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'lines', message: 'Add at least one item' }]);
      const lines: BillingLineOutDto[] = [];
      for (const l of rawLines) {
        const bi = api.billItems.find((x) => x.id === l.billItemId);
        if (!bi) return err(404, 'not_found', 'Bill item not found');
        lines.push({ ...l, code: bi.code, name: bi.name, amount: l.qty * l.price });
      }
      const total = lines.reduce((a, x) => a + x.amount, 0);
      const discountPct = (body.discountPct as number | null | undefined) ?? null;
      const discount = discountPct !== null ? Math.round((total * discountPct) / 100) : Number(body.discountAmt) || 0;
      const taxPct = (body.taxPct as number | null | undefined) ?? null;
      const tax = taxPct !== null ? Math.round(((total - discount) * taxPct) / 100) : Number(body.taxAmt) || 0;
      const b = { mobile: '', address: '', employee: '', remarks: '', recurring: false, ...body, id: id('bg'), billNo: `GB-${month}.${api.billings.length + 1}`, discountPct, discountAmt: discount, taxPct, taxAmt: tax, qty: lines.reduce((a, x) => a + x.qty, 0), total, net: Math.max(0, total - discount + tax), lines, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as BillingDto;
      api.billings.push(b);
      return json(201, b);
    }
    if (path === '/bill-settings' && method === 'GET') return json(200, page(api.billSettings.slice().reverse(), q));
    if (path === '/bill-settings' && method === 'POST') {
      const total = Number(body.total) || 0;
      const discountPct = (body.discountPct as number | null | undefined) ?? null;
      const discount = discountPct !== null ? Math.round((total * discountPct) / 100) : Number(body.discountAmt) || 0;
      const taxPct = (body.taxPct as number | null | undefined) ?? null;
      const tax = taxPct !== null ? Math.round(((total - discount) * taxPct) / 100) : Number(body.taxAmt) || 0;
      const s = { ...body, id: id('bs'), discountPct, discountAmt: discount, taxPct, taxAmt: tax, net: Math.max(0, total - discount + tax), createdAt: new Date().toISOString() } as unknown as BillSettingDto;
      api.billSettings.push(s);
      return json(201, s);
    }

    // ---- vehicles, drivers, collections, expenses, downtimes ----
    if (path === '/vehicles' && method === 'GET') return json(200, page(api.vehicles.slice().reverse(), q));
    if (path === '/vehicles' && method === 'POST') {
      if (api.vehicles.some((v) => v.number === body.number)) return err(409, 'number_taken', `The number ${String(body.number)} is already used by another vehicle`);
      const v = { model: '', dailyTarget: 0, status: 'Active', purchaseDate: '', purchasePrice: 0, note: '', photo: '', document: '', driverId: null, ...body, id: id('vh'), createdAt: new Date().toISOString() } as unknown as VehicleDto;
      api.vehicles.push(v);
      return json(201, v);
    }
    if ((m = path.match(/^\/vehicles\/([^/]+)$/))) {
      const v = api.vehicles.find((x) => x.id === m![1]);
      if (!v) return err(404, 'not_found', 'Vehicle not found');
      if (method === 'PATCH') {
        Object.assign(v, body);
        return json(200, v);
      }
      if (method === 'DELETE') {
        api.vehicles.splice(api.vehicles.indexOf(v), 1);
        return json(204, null);
      }
    }
    if (path === '/drivers' && method === 'GET') return json(200, page(api.drivers.slice().reverse(), q));
    if (path === '/drivers' && method === 'POST') {
      const d = { mobile: '', nid: '', status: 'Active', licenseNo: '', licenseExpiry: '', joinDate: '', deposit: 0, address: '', guarantor: '', guarantorMobile: '', note: '', ...body, id: id('dr'), createdAt: new Date().toISOString() } as unknown as DriverDto;
      api.drivers.push(d);
      return json(201, d);
    }
    if ((m = path.match(/^\/drivers\/([^/]+)$/))) {
      const d = api.drivers.find((x) => x.id === m![1]);
      if (!d) return err(404, 'not_found', 'Driver not found');
      if (method === 'PATCH') {
        Object.assign(d, body);
        return json(200, d);
      }
      if (method === 'DELETE') {
        api.drivers.splice(api.drivers.indexOf(d), 1);
        return json(204, null);
      }
    }
    if (path === '/vehicle-collections' && method === 'GET') return json(200, page(api.vehicleCollections.slice().reverse(), q));
    if (path === '/vehicle-collections' && method === 'POST') {
      const vehicle = api.vehicles.find((x) => x.id === body.vehicleId);
      if (!vehicle) return err(404, 'not_found', 'Vehicle not found');
      const driverId = (body.driverId as string | null | undefined) ?? vehicle.driverId;
      const driver = driverId ? api.drivers.find((x) => x.id === driverId) : undefined;
      const c = { status: 'Worked', expense: 0, deposited: false, remark: '', photo: '', ...body, id: id('vc'), driverId: driverId ?? null, deposit: Number(body.deposit) || vehicle.dailyTarget, vehicle: vehicle.number, driver: driver?.name ?? '', createdAt: new Date().toISOString() } as unknown as CollectDto;
      api.vehicleCollections.push(c);
      return json(201, c);
    }
    if ((m = path.match(/^\/vehicle-collections\/([^/]+)$/)) && method === 'PATCH') {
      const c = api.vehicleCollections.find((x) => x.id === m![1]);
      if (!c) return err(404, 'not_found', 'Collection not found');
      Object.assign(c, body);
      return json(200, c);
    }
    if (path === '/vehicle-expenses' && method === 'GET') return json(200, page(api.vehicleExpenses.slice().reverse(), q));
    if (path === '/vehicle-expenses' && method === 'POST') {
      const vehicle = api.vehicles.find((x) => x.id === body.vehicleId);
      if (!vehicle) return err(404, 'not_found', 'Vehicle not found');
      const e = { paidBy: 'Owner', payStatus: 'Paid', downtimeId: null, mechanic: '', billNo: '', description: '', photo: '', ...body, id: id('ve'), voucher: `CNGSVC-${month}.${api.vehicleExpenses.length + 1}`, vehicle: vehicle.number, createdAt: new Date().toISOString() } as unknown as ServiceExpenseDto;
      api.vehicleExpenses.push(e);
      return json(201, e);
    }
    if ((m = path.match(/^\/vehicle-expenses\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.vehicleExpenses.findIndex((x) => x.id === m![1]);
      if (i < 0) return err(404, 'not_found', 'Expense not found');
      api.vehicleExpenses.splice(i, 1);
      return json(204, null);
    }
    if (path === '/vehicle-downtimes' && method === 'GET') return json(200, page(api.vehicleDowntimes.slice().reverse(), q));
    if (path === '/vehicle-downtimes' && method === 'POST') {
      const vehicle = api.vehicles.find((x) => x.id === body.vehicleId);
      if (!vehicle) return err(404, 'not_found', 'Vehicle not found');
      const driver = vehicle.driverId ? api.drivers.find((x) => x.id === vehicle.driverId) : undefined;
      const from = String(body.from);
      const restarted = String(body.restarted ?? '');
      const days = restarted ? Math.max(1, Math.round((Date.parse(restarted) - Date.parse(from)) / 86400000) + 1) : 1;
      const dt = { restarted: '', type: 'Full Day', note: '', photo: '', ...body, id: id('dt'), loss: Number(body.loss) || vehicle.dailyTarget * days, vehicle: vehicle.number, driver: driver?.name ?? '', createdAt: new Date().toISOString() } as unknown as DowntimeDto;
      api.vehicleDowntimes.push(dt);
      return json(201, dt);
    }
    if ((m = path.match(/^\/vehicle-downtimes\/([^/]+)$/))) {
      const dt = api.vehicleDowntimes.find((x) => x.id === m![1]);
      if (!dt) return err(404, 'not_found', 'Downtime not found');
      if (method === 'PATCH') {
        Object.assign(dt, body);
        return json(200, dt);
      }
      if (method === 'DELETE') {
        api.vehicleDowntimes.splice(api.vehicleDowntimes.indexOf(dt), 1);
        return json(204, null);
      }
    }

    // ---- mobile banking ----
    const mbEffectOf = (kind: string, amount: number) => {
      if (['Cash In', 'Send Money', 'B2B Sell', 'Load/Card Sell'].includes(kind)) return { service: -amount, cash: amount };
      if (['Cash Out', 'B2B Buy', 'Load/Card Buy'].includes(kind)) return { service: amount, cash: 0 - amount };
      if (kind === 'Due Collect') return { service: 0, cash: amount };
      if (kind === 'Due Pay') return { service: 0, cash: -amount };
      return { service: amount, cash: 0 };
    };
    if (path === '/mb-services' && method === 'GET') return json(200, api.mbServices.slice().sort((a, b) => a.order - b.order));
    if (path === '/mb-services' && method === 'POST') {
      const s = { number: '', opening: 0, openingDate: '', order: 0, active: true, ...body, id: id('ms'), createdAt: new Date().toISOString() } as unknown as MbServiceDto;
      api.mbServices.push(s);
      return json(201, s);
    }
    if ((m = path.match(/^\/mb-services\/([^/]+)$/)) && method === 'PATCH') {
      const s = api.mbServices.find((x) => x.id === m![1]);
      if (!s) return err(404, 'not_found', 'Service not found');
      Object.assign(s, body);
      return json(200, s);
    }
    if (path === '/mb-entries' && method === 'GET') return json(200, page(api.mbEntries.slice().reverse(), q));
    if (path === '/mb-entries' && method === 'POST') {
      const svc = body.serviceId ? api.mbServices.find((x) => x.id === body.serviceId) : undefined;
      if (body.serviceId && !svc) return err(404, 'not_found', 'Service not found');
      const fx = body.type === 'Balance Adjust' ? { cash: Number(body.cash) || 0, service: Number(body.serviceDelta) || 0 } : mbEffectOf(String(body.type), Number(body.amount) || 0);
      const due = body.due ? Number(body.amount) || 0 : 0;
      const e = { refNo: '', note: '', profit: 0, ...body, id: id('me'), invoice: `MB-${String(body.at).slice(0, 10).replace(/-/g, '')}.${api.mbEntries.length + 1}`, service: svc?.name ?? body.service ?? '', cash: due ? 0 : fx.cash, serviceDelta: fx.service, due, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as MbEntryDto;
      api.mbEntries.push(e);
      if (due > 0 && body.party) {
        const receivable = ['Cash In', 'Send Money', 'B2B Sell', 'Load/Card Sell', 'Due Collect'].includes(String(body.type));
        const kind = receivable ? 'Receivable' : 'Payable';
        const there = api.mbPeople.find((p) => p.name.toLowerCase() === String(body.party).toLowerCase() && p.kind === kind);
        if (there) {
          there.amount += due;
          there.lastEntry = String(body.at);
        } else {
          api.mbPeople.push({ id: id('mp'), name: String(body.party), mobile: String(body.partyMobile ?? ''), kind, amount: due, lastEntry: String(body.at), active: true, createdAt: new Date().toISOString() });
        }
      }
      return json(201, e);
    }
    if ((m = path.match(/^\/mb-entries\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.mbEntries.findIndex((x) => x.id === m![1]);
      if (i < 0) return err(404, 'not_found', 'Entry not found');
      api.mbEntries.splice(i, 1);
      return json(204, null);
    }
    if (path === '/mb-people' && method === 'GET') return json(200, page(api.mbPeople.slice().reverse(), q));
    if (path === '/mb-people' && method === 'POST') {
      const p = { mobile: '', active: true, ...body, id: id('mp'), lastEntry: '', createdAt: new Date().toISOString() } as unknown as MbPersonDto;
      api.mbPeople.push(p);
      return json(201, p);
    }
    if ((m = path.match(/^\/mb-people\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.mbPeople.findIndex((x) => x.id === m![1]);
      if (i < 0) return err(404, 'not_found', 'Person not found');
      api.mbPeople.splice(i, 1);
      return json(204, null);
    }
    if (path === '/mb-settings') {
      if (method === 'PUT') {
        api.mbSettings = body as unknown as MbSettingsDto;
        return json(200, api.mbSettings);
      }
      return json(200, api.mbSettings);
    }

    // ---- cylinder ----
    if (path === '/cylinder-setup') {
      if (method === 'PUT') {
        api.cylinderSetup = body as unknown as CylinderSetupDto;
        return json(200, api.cylinderSetup);
      }
      return json(200, api.cylinderSetup);
    }
    if (path === '/cylinder-tests' && method === 'GET') return json(200, page(api.cylinderTests.slice().reverse(), q));
    if (path === '/cylinder-tests' && method === 'POST') {
      const setup = api.cylinderSetup;
      const totalExp = body.totalExp === null || body.totalExp === undefined ? null : Number(body.totalExp);
      const permExp = body.permExp === null || body.permExp === undefined ? null : Number(body.permExp);
      const elastic = totalExp !== null && permExp !== null ? Math.max(0, totalExp - permExp) : null;
      const percent = elastic !== null && totalExp ? Math.round((elastic / totalExp) * 1000) / 10 : null;
      const result = percent === null || percent <= Number(body.peLimit) ? 'PASS' : 'FAIL';
      const next = String(body.date);
      const t = { steam: true, remark: '', testedBy: '', approvedBy: '', scan: '', refNo: '', ...body, id: id('ct'), cert: `${setup?.prefix ?? 'SRC-'}${String(api.cylinderTests.length + 1).padStart(setup?.padding ?? 8, '0')}`, totalExp, permExp, elastic, percent, result, next, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as CylinderTestDto;
      api.cylinderTests.push(t);
      return json(201, t);
    }
    if ((m = path.match(/^\/cylinder-tests\/([^/]+)$/)) && method === 'DELETE') {
      const i = api.cylinderTests.findIndex((x) => x.id === m![1]);
      if (i < 0) return err(404, 'not_found', 'Cylinder test not found');
      api.cylinderTests.splice(i, 1);
      return json(204, null);
    }

    // ---- payroll ----
    const employeeOf = (eid: unknown) => api.employees.find((e) => e.id === eid);
    if (path === '/wages-items' && method === 'GET') return json(200, page(api.wagesItems.slice().reverse(), q));
    if (path === '/wages-items' && method === 'POST') {
      const w = { price: 0, active: true, ...body, id: id('wi'), code: `WI${String(api.wagesItems.length + 1).padStart(5, '0')}`, entry: 'Demo', createdAt: new Date().toISOString() } as unknown as WagesItemDto;
      api.wagesItems.push(w);
      return json(201, w);
    }
    if ((m = path.match(/^\/wages-items\/([^/]+)$/)) && method === 'PATCH') {
      const w = api.wagesItems.find((x) => x.id === m![1]);
      if (!w) return err(404, 'not_found', 'Wages item not found');
      Object.assign(w, body);
      return json(200, w);
    }

    if (path === '/honoraria' && method === 'GET') return json(200, page(api.honoraria.slice().reverse(), q));
    if (path === '/honoraria' && method === 'POST') {
      const lines = (body.lines as Array<Record<string, unknown>>).map((l) => ({ ...l, amount: Number(l.qty) * Number(l.price) }));
      const h = { ...body, lines, total: lines.reduce((a, l) => a + l.amount, 0), id: id('hon'), invoice: `WG-${month}.${api.honoraria.length + 1}`, employeeName: employeeOf(body.employeeId)?.name ?? '', entry: 'Demo', createdAt: new Date().toISOString() } as unknown as HonorariumDto;
      api.honoraria.push(h);
      return json(201, h);
    }
    if ((m = path.match(/^\/honoraria\/([^/]+)$/)) && method === 'PATCH') {
      const h = api.honoraria.find((x) => x.id === m![1]);
      if (!h) return err(404, 'not_found', 'Honorarium not found');
      const lines = body.lines ? (body.lines as Array<Record<string, unknown>>).map((l) => ({ ...l, amount: Number(l.qty) * Number(l.price) })) : h.lines;
      Object.assign(h, { ...body, lines, total: lines.reduce((a: number, l: { amount: number }) => a + l.amount, 0) });
      return json(200, h);
    }

    if (path === '/salary-settings' && method === 'GET') return json(200, page(api.salarySettings.slice().reverse(), q));
    if (path === '/salary-settings' && method === 'POST') {
      const basic = Number(body.basic) || 0;
      const overTimeAmount = Number(body.overTimeAmount) || 0;
      const absentAmount = Number(body.absentAmount) || 0;
      const totalSalary = basic + overTimeAmount;
      const s = { ...body, id: id('ss'), employeeName: employeeOf(body.employeeId)?.name ?? '', designation: '', totalSalary, grandTotal: Math.max(0, totalSalary - absentAmount), createdAt: new Date().toISOString() } as unknown as SalarySettingDto;
      api.salarySettings.push(s);
      return json(201, s);
    }

    if (path === '/salary-payments' && method === 'GET') return json(200, page(api.salaryPayments.slice().reverse(), q));
    if (path === '/salary-payments' && method === 'POST') {
      const person = employeeOf(body.employeeId);
      const p = { ...body, id: id('sp'), invoice: `EP-${month}.${api.salaryPayments.length + 1}`, employeeName: person?.name ?? '', mobile: person?.mobile ?? '', address: person?.address ?? '', entry: 'Demo', createdAt: new Date().toISOString() } as unknown as SalaryPaymentDto;
      api.salaryPayments.push(p);
      return json(201, p);
    }
    if ((m = path.match(/^\/salary-payments\/([^/]+)$/)) && method === 'PATCH') {
      const p = api.salaryPayments.find((x) => x.id === m![1]);
      if (!p) return err(404, 'not_found', 'Salary payment not found');
      Object.assign(p, body);
      return json(200, p);
    }

    if (path === '/attendance' && method === 'GET') return json(200, page(api.attendance.slice().reverse(), q));
    if (path === '/attendance' && method === 'POST') {
      const earlier = api.attendance.find((x) => x.date === body.date);
      if (earlier) {
        Object.assign(earlier, { marks: body.marks });
        return json(200, earlier);
      }
      const a = { ...body, id: id('att'), createdAt: new Date().toISOString() } as unknown as AttendanceDto;
      api.attendance.push(a);
      return json(201, a);
    }
    if ((m = path.match(/^\/attendance\/([^/]+)$/)) && method === 'PATCH') {
      const a = api.attendance.find((x) => x.id === m![1]);
      if (!a) return err(404, 'not_found', 'Attendance not found');
      a.marks = body.marks as AttendanceDto['marks'];
      return json(200, a);
    }

    if (path === '/sr-commissions' && method === 'GET') return json(200, page(api.srCommissions.slice().reverse(), q));

    // ---- tasks ----
    if (path === '/tasks' && method === 'GET') return json(200, page(api.tasks.slice().reverse(), q));
    if (path === '/tasks' && method === 'POST') {
      if (!String(body.title ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'title', message: 'Task Name is required' }]);
      const today = new Date().toISOString().slice(0, 10);
      const remindDate = String(body.remindDate ?? '');
      const completed = Boolean(body.completed);
      const task = {
        remindDate: '', description: '', priority: 'Normal', status: 'Pending', completed: false, assignedToId: null,
        ...body,
        id: id('tsk'), taskNo: `TASK-${String(api.tasks.length + 1).padStart(5, '0')}`,
        assignedToName: employeeOf(body.assignedToId)?.name ?? '',
        reminded: remindDate !== '' && remindDate <= today && !completed,
        entry: 'Demo', createdAt: new Date().toISOString(),
      } as unknown as TaskDto;
      api.tasks.push(task);
      return json(201, task);
    }
    if ((m = path.match(/^\/tasks\/([^/]+)$/)) && method === 'PATCH') {
      const task = api.tasks.find((x) => x.id === m![1]);
      if (!task) return err(404, 'not_found', 'Task not found');
      Object.assign(task, body);
      if (body.assignedToId !== undefined) task.assignedToName = employeeOf(body.assignedToId)?.name ?? '';
      const today = new Date().toISOString().slice(0, 10);
      task.reminded = task.remindDate !== '' && task.remindDate <= today && !task.completed;
      return json(200, task);
    }

    // ---- reminders ----
    const weekdayOf = (date: string) => {
      const [y, mo, d] = date.split('-').map(Number);
      return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(y!, mo! - 1, d!)).getUTCDay()]!;
    };
    if (path === '/reminders' && method === 'GET') return json(200, page(api.reminders.slice().reverse(), q));
    if (path === '/reminders' && method === 'POST') {
      if (!String(body.remarks ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'remarks', message: 'Remarks is required' }]);
      const reminder = {
        reminderType: 'Once', type: '', name: '', mobile: '', address: '', amount: 0, finished: false,
        ...body,
        id: id('rem'), invoiceNo: `REM-${String(api.reminders.length + 1).padStart(5, '0')}`,
        day: weekdayOf(String(body.date)),
        entry: 'Demo', createdAt: new Date().toISOString(),
      } as unknown as ReminderDto;
      api.reminders.push(reminder);
      return json(201, reminder);
    }
    if ((m = path.match(/^\/reminders\/([^/]+)$/)) && method === 'PATCH') {
      const reminder = api.reminders.find((x) => x.id === m![1]);
      if (!reminder) return err(404, 'not_found', 'Reminder not found');
      Object.assign(reminder, body);
      if (body.date !== undefined) reminder.day = weekdayOf(reminder.date);
      return json(200, reminder);
    }

    // ---- tickets ----
    if (path === '/tickets' && method === 'GET') return json(200, page(api.tickets.slice().reverse(), q));
    if (path === '/tickets' && method === 'POST') {
      if (!String(body.subject ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'subject', message: 'Subject is required' }]);
      if (!String(body.description ?? '').trim()) return err(400, 'validation_error', 'Some fields are not valid', [{ path: 'description', message: 'Description is required' }]);
      const ticket = {
        category: 'Other', attachments: [], status: 'Open', replied: false,
        ...body,
        id: id('tk'), ticketId: `TI-${String(api.tickets.length + 1).padStart(5, '0')}`,
        entry: 'Demo', createdAt: new Date().toISOString(),
      } as unknown as TicketDto;
      api.tickets.push(ticket);
      return json(201, ticket);
    }
    if ((m = path.match(/^\/tickets\/([^/]+)$/)) && method === 'PATCH') {
      const ticket = api.tickets.find((x) => x.id === m![1]);
      if (!ticket) return err(404, 'not_found', 'Ticket not found');
      Object.assign(ticket, body);
      return json(200, ticket);
    }

    // ---- software updates ----
    if (path === '/software-updates' && method === 'GET') return json(200, api.softwareUpdates.slice().sort((a, b) => b.number - a.number));
    if (path === '/software-updates/summary' && method === 'GET') {
      const read = api.softwareUpdates.filter((u) => u.read).length;
      return json(200, { total: api.softwareUpdates.length, read, unread: api.softwareUpdates.length - read });
    }
    if ((m = path.match(/^\/software-updates\/([^/]+)\/read$/)) && method === 'POST') {
      const update = api.softwareUpdates.find((u) => u.id === m![1]);
      if (!update) return err(404, 'not_found', 'Software update not found');
      update.read = true;
      return json(204, null);
    }
    if (path === '/software-updates/read-all' && method === 'POST') {
      api.softwareUpdates.forEach((u) => (u.read = true));
      return json(204, null);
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
