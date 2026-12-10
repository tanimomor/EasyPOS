import type {
  BillingDto,
  BillingLineOutDto,
  BillItemDto,
  BillSettingDto,
  CollectDto,
  CouponDto,
  CreateBillingDto,
  CreateBillItemDto,
  CreateBillSettingDto,
  CreateCollectDto,
  CreateCouponDto,
  CreateCylinderTestDto,
  CreateDowntimeDto,
  CreateDriverDto,
  CreateGiftCardDto,
  CreateInstallmentDto,
  CreateMbEntryDto,
  CreateMbPersonDto,
  CreateMbServiceDto,
  CreateServiceExpenseDto,
  CreateTargetDto,
  CreateUtilityDocDto,
  CreateVehicleDto,
  CreateWarrantyBatchDto,
  CylinderSetupDto,
  CylinderTestDto,
  DowntimeDto,
  DriverDto,
  GiftCardDto,
  InstallmentDto,
  MbEntryDto,
  MbPersonDto,
  MbServiceDto,
  MbSettingsDto,
  Page,
  ServiceExpenseDto,
  StockAuditDto,
  TargetDto,
  UpdateWarrantyDto,
  UtilityDocDto,
  UtilityDocLineOutDto,
  VehicleDto,
  WarrantyDto,
} from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';
import { createCollection } from '@/shared/lib/local-collection';
import { toPoisha, toTaka } from '@/shared/lib/money';

/** Every collection of Others lives here, so moving a screen to the API changes this file only. */

type Lines = Array<Record<string, string | number | boolean>>;

const n = (v: unknown) => Number(v) || 0;

/** An invoice of lines: a transfer, a quotation, a chalan or a damage. */
export type LineDoc = {
  id: string;
  invoice: string;
  date: string;
  fromBranch: string;
  toBranch: string;
  clientCode: string;
  clientName: string;
  mobile: string;
  address: string;
  damageType: string;
  remarks: string;
  transport: number | '';
  others: number | '';
  discountPct: number | '';
  discountAmt: number | '';
  cash: number | '';
  cashAuto: boolean;
  itemCount: number;
  totalQty: number;
  total: number;
  net: number;
  due: number;
  lines: Lines;
  entry: string;
};

const docLineOf = (l: UtilityDocLineOutDto): Record<string, string | number | boolean> => ({ itemId: l.itemId, itemCode: l.itemCode, name: l.name, unit: l.unit, qty: l.qty, damageQty: l.damageQty, price: toTaka(l.price), amount: toTaka(l.amount), note: l.note });
const docLineBody = (l: Record<string, unknown>) => ({ itemId: String(l.itemId ?? ''), qty: Number(l.qty) || 1, damageQty: Number(l.damageQty) || 0, price: toPoisha(Number(l.price) || 0), note: String(l.note ?? '') });

const docOf = (d: UtilityDocDto): LineDoc => ({ ...d, transport: toTaka(d.transport), others: toTaka(d.others), discountPct: d.discountPct ?? '', discountAmt: toTaka(d.discountAmt), cash: toTaka(d.cash), total: toTaka(d.total), net: toTaka(d.net), due: toTaka(d.due), lines: d.lines.map(docLineOf) });
const docBody = (v: Omit<LineDoc, 'id'>): CreateUtilityDocDto => ({
  date: v.date, fromBranch: v.fromBranch, toBranch: v.toBranch, clientCode: v.clientCode, clientName: v.clientName || 'Cash', mobile: v.mobile, address: v.address, damageType: v.damageType, remarks: v.remarks,
  transport: toPoisha(Number(v.transport) || 0), others: toPoisha(Number(v.others) || 0), discountPct: v.discountPct === '' ? null : Number(v.discountPct), discountAmt: toPoisha(Number(v.discountAmt) || 0),
  cash: toPoisha(Number(v.cash) || 0), cashAuto: v.cashAuto, lines: v.lines.map(docLineBody),
});

const docCollection = (path: 'transfer-docs' | 'quotations' | 'chalans' | 'damages') =>
  createApiCollection<LineDoc>(path, {
    list: async (page, limit) => {
      const p = await http.get<Page<UtilityDocDto>>(`/${path}`, { page, limit });
      return { ...p, items: p.items.map(docOf) };
    },
    create: async (row) => docOf(await http.post<UtilityDocDto>(`/${path}`, docBody(row))),
    remove: (id) => http.delete(`/${path}/${id}`),
  });
export const transfers = docCollection('transfer-docs');
export const quotations = docCollection('quotations');
export const chalans = docCollection('chalans');
export const damages = docCollection('damages');

export type Coupon = {
  id: string;
  name: string;
  code: string;
  type: string;
  discount: number | '';
  usageLimit: number | '';
  used: number;
  start: string;
  end: string;
  description: string;
  active: boolean;
};

const couponOf = (d: CouponDto): Coupon => ({ ...d, usageLimit: d.usageLimit ?? '', discount: d.type === 'Fixed' ? toTaka(d.discount) : d.discount });
const couponBody = (c: Partial<Coupon>): Partial<CreateCouponDto> => ({
  ...c,
  type: c.type as CreateCouponDto['type'],
  usageLimit: c.usageLimit === undefined ? undefined : c.usageLimit === '' ? null : Number(c.usageLimit),
  discount: c.discount === undefined ? undefined : c.type === 'Fixed' ? toPoisha(Number(c.discount) || 0) : Number(c.discount) || 0,
});

export const coupons = createApiCollection<Coupon>('others-coupons', {
  list: async (page, limit) => {
    const p = await http.get<Page<CouponDto>>('/coupons', { page, limit });
    return { ...p, items: p.items.map(couponOf) };
  },
  create: async (row) => couponOf(await http.post<CouponDto>('/coupons', couponBody(row))),
  update: async (id, patch) => couponOf(await http.patch<CouponDto>(`/coupons/${id}`, couponBody(patch))),
});

export type GiftCard = { id: string; cardNo: string; customer: string; issued: string; expiry: string; amount: number | ''; active: boolean };

const giftCardOf = (d: GiftCardDto): GiftCard => ({ ...d, amount: toTaka(d.amount) });
const giftCardBody = (g: Partial<GiftCard>): Partial<CreateGiftCardDto> => ({ ...g, amount: g.amount === undefined ? undefined : toPoisha(Number(g.amount) || 0) });

export const giftCards = createApiCollection<GiftCard>('others-gift-cards', {
  list: async (page, limit) => {
    const p = await http.get<Page<GiftCardDto>>('/gift-cards', { page, limit });
    return { ...p, items: p.items.map(giftCardOf) };
  },
  create: async (row) => giftCardOf(await http.post<GiftCardDto>('/gift-cards', giftCardBody(row))),
  update: async (id, patch) => giftCardOf(await http.patch<GiftCardDto>(`/gift-cards/${id}`, giftCardBody(patch))),
});

export type Target = {
  id: string;
  type: string;
  reference: string;
  refCode: string;
  period: string;
  start: string;
  end: string;
  target: number | '';
  achieved: number | '';
};

const targetOf = (d: TargetDto): Target => ({ ...d, target: toTaka(d.target), achieved: toTaka(d.achieved) });
const targetBody = (t: Partial<Target>): Partial<CreateTargetDto> => ({ ...t, type: t.type as CreateTargetDto['type'], period: t.period as CreateTargetDto['period'], target: t.target === undefined ? undefined : toPoisha(Number(t.target) || 0), achieved: t.achieved === undefined ? undefined : toPoisha(Number(t.achieved) || 0) });

export const targets = createApiCollection<Target>('others-targets', {
  list: async (page, limit) => {
    const p = await http.get<Page<TargetDto>>('/targets', { page, limit });
    return { ...p, items: p.items.map(targetOf) };
  },
  create: async (row) => targetOf(await http.post<TargetDto>('/targets', targetBody(row))),
  update: async (id, patch) => targetOf(await http.patch<TargetDto>(`/targets/${id}`, targetBody(patch))),
});

export type Installment = {
  id: string;
  installmentId: string;
  invoice: string;
  clientName: string;
  mobile: string;
  total: number | '';
  down: number | '';
  remaining: number;
  type: string;
  date: string;
  amount: number | '';
  count: number | '';
  paid: number;
  reminder: boolean;
  complete: boolean;
  endedBy: string;
  endedDate: string;
};

const installmentOf = (d: InstallmentDto): Installment => ({ ...d, total: toTaka(d.total), down: toTaka(d.down), remaining: toTaka(d.remaining), amount: toTaka(d.amount) });
const installmentBody = (i: Partial<Installment>): Partial<CreateInstallmentDto> => ({
  ...i,
  type: i.type as CreateInstallmentDto['type'],
  total: i.total === undefined ? undefined : toPoisha(Number(i.total) || 0),
  down: i.down === undefined ? undefined : toPoisha(Number(i.down) || 0),
  amount: i.amount === undefined ? undefined : toPoisha(Number(i.amount) || 0),
  count: i.count === undefined ? undefined : Number(i.count) || 1,
});

export const installments = createApiCollection<Installment>('others-installments', {
  list: async (page, limit) => {
    const p = await http.get<Page<InstallmentDto>>('/installments', { page, limit });
    return { ...p, items: p.items.map(installmentOf) };
  },
  create: async (row) => installmentOf(await http.post<InstallmentDto>('/installments', installmentBody(row))),
  update: async (id, patch) => installmentOf(await http.patch<InstallmentDto>(`/installments/${id}`, installmentBody(patch))),
});

export type BillItem = { id: string; code: string; name: string; price: number | ''; description: string; active: boolean; entry: string };

const billItemOf = (d: BillItemDto): BillItem => ({ ...d, price: toTaka(d.price) });
const billItemBody = (b: Partial<BillItem>): Partial<CreateBillItemDto> => ({ ...b, price: b.price === undefined ? undefined : toPoisha(Number(b.price) || 0) });

export const billItems = createApiCollection<BillItem>('others-bill-items', {
  list: async (page, limit) => {
    const p = await http.get<Page<BillItemDto>>('/bill-items', { page, limit });
    return { ...p, items: p.items.map(billItemOf) };
  },
  create: async (row) => billItemOf(await http.post<BillItemDto>('/bill-items', billItemBody(row))),
  update: async (id, patch) => billItemOf(await http.patch<BillItemDto>(`/bill-items/${id}`, billItemBody(patch))),
});

export type Billing = {
  id: string;
  billNo: string;
  date: string;
  clientName: string;
  mobile: string;
  address: string;
  employee: string;
  remarks: string;
  recurring: boolean;
  discountPct: number | '';
  discountAmt: number | '';
  taxPct: number | '';
  taxAmt: number | '';
  qty: number;
  total: number;
  net: number;
  lines: Lines;
  entry: string;
};

const billingLineOf = (l: BillingLineOutDto): Record<string, string | number | boolean> => ({ billItemId: l.billItemId, code: l.code, name: l.name, qty: l.qty, price: toTaka(l.price), amount: toTaka(l.amount) });
const billingLineBody = (l: Record<string, unknown>) => ({ billItemId: String(l.billItemId ?? ''), qty: Number(l.qty) || 1, price: toPoisha(Number(l.price) || 0) });
const billingOf = (d: BillingDto): Billing => ({ ...d, discountPct: d.discountPct ?? '', discountAmt: toTaka(d.discountAmt), taxPct: d.taxPct ?? '', taxAmt: toTaka(d.taxAmt), total: toTaka(d.total), net: toTaka(d.net), lines: d.lines.map(billingLineOf) });
const billingBody = (b: Omit<Billing, 'id'>): CreateBillingDto => ({
  date: b.date, clientName: b.clientName, mobile: b.mobile, address: b.address, employee: b.employee, remarks: b.remarks, recurring: b.recurring,
  discountPct: b.discountPct === '' ? null : Number(b.discountPct), discountAmt: toPoisha(Number(b.discountAmt) || 0), taxPct: b.taxPct === '' ? null : Number(b.taxPct), taxAmt: toPoisha(Number(b.taxAmt) || 0),
  lines: b.lines.map(billingLineBody),
});

export const billings = createApiCollection<Billing>('others-billings', {
  list: async (page, limit) => {
    const p = await http.get<Page<BillingDto>>('/billings', { page, limit });
    return { ...p, items: p.items.map(billingOf) };
  },
  create: async (row) => billingOf(await http.post<BillingDto>('/billings', billingBody(row))),
});

export type BillSetting = { id: string; date: string; month: string; customer: string; total: number; discountPct: number | ''; discountAmt: number | ''; taxPct: number | ''; taxAmt: number | ''; net: number };

const billSettingOf = (d: BillSettingDto): BillSetting => ({ ...d, discountPct: d.discountPct ?? '', discountAmt: toTaka(d.discountAmt), taxPct: d.taxPct ?? '', taxAmt: toTaka(d.taxAmt), total: toTaka(d.total), net: toTaka(d.net) });
const billSettingBody = (s: Omit<BillSetting, 'id'>): CreateBillSettingDto => ({ date: s.date, month: s.month, customer: s.customer, total: toPoisha(Number(s.total) || 0), discountPct: s.discountPct === '' ? null : Number(s.discountPct), discountAmt: toPoisha(Number(s.discountAmt) || 0), taxPct: s.taxPct === '' ? null : Number(s.taxPct), taxAmt: toPoisha(Number(s.taxAmt) || 0) });

export const billSettings = createApiCollection<BillSetting>('others-bill-settings', {
  list: async (page, limit) => {
    const p = await http.get<Page<BillSettingDto>>('/bill-settings', { page, limit });
    return { ...p, items: p.items.map(billSettingOf) };
  },
  create: async (row) => billSettingOf(await http.post<BillSettingDto>('/bill-settings', billSettingBody(row))),
});

/** A warranty case moves received -> sent -> returned -> delivered. */
export type Warranty = {
  id: string;
  wid: string;
  date: string;
  clientCode: string;
  customer: string;
  mobile: string;
  address: string;
  itemCode: string;
  item: string;
  serial: string;
  newSerial: string;
  problem: string;
  status: 'Pending' | 'Sent' | 'Returned' | 'Delivered';
  supplier: string;
  supplierMobile: string;
  supplierAddress: string;
  transport: string;
  sentDate: string;
  returnDate: string;
  returnStatus: string;
  supplierCost: number | '';
  deliveredDate: string;
  total: number | '';
  paid: number | '';
};
const warrantyOf = (d: WarrantyDto): Warranty => ({ ...d, supplierCost: toTaka(d.supplierCost), total: toTaka(d.total), paid: toTaka(d.paid) });
const warrantyUpdateBody = (w: Partial<Warranty>): Partial<UpdateWarrantyDto> => ({ ...w, status: w.status as UpdateWarrantyDto['status'], supplierCost: w.supplierCost === undefined ? undefined : toPoisha(Number(w.supplierCost) || 0), total: w.total === undefined ? undefined : toPoisha(Number(w.total) || 0), paid: w.paid === undefined ? undefined : toPoisha(Number(w.paid) || 0) });

export const warranties = createApiCollection<Warranty>('others-warranties', {
  list: async (page, limit) => {
    const p = await http.get<Page<WarrantyDto>>('/warranties', { page, limit });
    return { ...p, items: p.items.map(warrantyOf) };
  },
  update: async (id, patch) => warrantyOf(await http.patch<WarrantyDto>(`/warranties/${id}`, warrantyUpdateBody(patch))),
});

/** Receives a batch of products together, as one warranty ID; then re-fetches the list. */
export async function receiveWarrantyBatch(input: { clientCode: string; customer: string; mobile: string; address: string; total: number; paid: number; sms: boolean; items: Array<{ productId: string; serial: string; problem: string }> }) {
  const body: CreateWarrantyBatchDto = { ...input, total: toPoisha(input.total), paid: toPoisha(input.paid) };
  const rows = await http.post<WarrantyDto[]>('/warranties', body);
  warranties.reload();
  return rows.map(warrantyOf);
}

export type MbService = { id: string; name: string; type: string; number: string; opening: number | ''; openingDate: string; order: number | ''; active: boolean };

const mbServiceOf = (d: MbServiceDto): MbService => ({ ...d, opening: toTaka(d.opening) });
const mbServiceBody = (s: Partial<MbService>): Partial<CreateMbServiceDto> => ({ ...s, type: s.type as CreateMbServiceDto['type'], order: s.order === '' ? undefined : (s.order as number | undefined), opening: s.opening === undefined ? undefined : toPoisha(Number(s.opening) || 0) });

export const mbServices = createApiCollection<MbService>('mb-services', {
  list: async () => {
    const rows = await http.get<MbServiceDto[]>('/mb-services');
    return { items: rows.map(mbServiceOf), pages: 1 };
  },
  create: async (row) => mbServiceOf(await http.post<MbServiceDto>('/mb-services', mbServiceBody(row))),
  update: async (id, patch) => mbServiceOf(await http.patch<MbServiceDto>(`/mb-services/${id}`, mbServiceBody(patch))),
});

export type MbEntry = { id: string; at: string; type: string; serviceId: string; service: string; party: string; partyMobile?: string; amount: number; profit: number; cash: number; serviceDelta: number; due: number; refNo: string; invoice: string; note: string; entry: string };

const mbEntryOf = (d: MbEntryDto): MbEntry => ({ ...d, serviceId: d.serviceId ?? '', partyMobile: '' });
const mbEntryBody = (e: Omit<MbEntry, 'id'>): CreateMbEntryDto => ({ at: e.at, type: e.type as CreateMbEntryDto['type'], serviceId: e.serviceId || null, service: e.service, party: e.party, partyMobile: e.partyMobile ?? '', amount: e.amount, profit: e.profit, due: e.due > 0, refNo: e.refNo, note: e.note, cash: e.cash, serviceDelta: e.serviceDelta });

export const mbEntries = createApiCollection<MbEntry>('mb-entries', {
  list: async (page, limit) => {
    const p = await http.get<Page<MbEntryDto>>('/mb-entries', { page, limit });
    return { ...p, items: p.items.map(mbEntryOf) };
  },
  create: async (row) => mbEntryOf(await http.post<MbEntryDto>('/mb-entries', mbEntryBody(row))),
  remove: (id) => http.delete(`/mb-entries/${id}`),
});

export type MbPerson = { id: string; name: string; mobile: string; kind: 'Receivable' | 'Payable'; amount: number; lastEntry: string; active: boolean };

const mbPersonOf = (d: MbPersonDto): MbPerson => ({ ...d, amount: toTaka(d.amount) });
const mbPersonBody = (p: Omit<MbPerson, 'id'>): CreateMbPersonDto => ({ name: p.name, mobile: p.mobile, kind: p.kind, amount: toPoisha(Number(p.amount) || 0), active: p.active });

export const mbPeople = createApiCollection<MbPerson>('mb-people', {
  list: async (page, limit) => {
    const p = await http.get<Page<MbPersonDto>>('/mb-people', { page, limit });
    return { ...p, items: p.items.map(mbPersonOf) };
  },
  create: async (row) => mbPersonOf(await http.post<MbPersonDto>('/mb-people', mbPersonBody(row))),
  remove: (id) => http.delete(`/mb-people/${id}`),
});

export type MbSettings = { id: string; handCashOpening: number; handCashDate: string };

const mbSettingsOf = (d: MbSettingsDto): MbSettings => ({ id: 'mb-settings', ...d, handCashOpening: toTaka(d.handCashOpening) });
const mbSettingsBody = (s: Partial<MbSettings>) => ({ handCashOpening: toPoisha(Number(s.handCashOpening) || 0), handCashDate: s.handCashDate ?? '' });

export const mbSettings = createApiCollection<MbSettings>('mb-settings', {
  list: async () => ({ items: [mbSettingsOf(await http.get<MbSettingsDto>('/mb-settings'))], pages: 1 }),
  create: async (row) => mbSettingsOf(await http.put<MbSettingsDto>('/mb-settings', mbSettingsBody(row))),
  update: async (_id, patch) => mbSettingsOf(await http.put<MbSettingsDto>('/mb-settings', mbSettingsBody(patch))),
});

export type Vehicle = { id: string; number: string; model: string; dailyTarget: number | ''; status: string; purchaseDate: string; purchasePrice: number | ''; note: string; photo: string; document: string; driverId: string };

const vehicleOf = (d: VehicleDto): Vehicle => ({ ...d, driverId: d.driverId ?? '', dailyTarget: toTaka(d.dailyTarget), purchasePrice: toTaka(d.purchasePrice) });
const vehicleBody = (v: Partial<Vehicle>): Partial<CreateVehicleDto> => ({ ...v, status: v.status as CreateVehicleDto['status'], driverId: v.driverId === undefined ? undefined : v.driverId || null, dailyTarget: v.dailyTarget === undefined ? undefined : toPoisha(Number(v.dailyTarget) || 0), purchasePrice: v.purchasePrice === undefined ? undefined : toPoisha(Number(v.purchasePrice) || 0) });

export const vehicles = createApiCollection<Vehicle>('vehicles', {
  list: async (page, limit) => {
    const p = await http.get<Page<VehicleDto>>('/vehicles', { page, limit });
    return { ...p, items: p.items.map(vehicleOf) };
  },
  create: async (row) => vehicleOf(await http.post<VehicleDto>('/vehicles', vehicleBody(row))),
  update: async (id, patch) => vehicleOf(await http.patch<VehicleDto>(`/vehicles/${id}`, vehicleBody(patch))),
  remove: (id) => http.delete(`/vehicles/${id}`),
});

export type Driver = { id: string; name: string; mobile: string; nid: string; status: string; licenseNo: string; licenseExpiry: string; joinDate: string; deposit: number | ''; address: string; guarantor: string; guarantorMobile: string; note: string };

const driverOf = (d: DriverDto): Driver => ({ ...d, deposit: toTaka(d.deposit) });
const driverBody = (d: Partial<Driver>): Partial<CreateDriverDto> => ({ ...d, status: d.status as CreateDriverDto['status'], deposit: d.deposit === undefined ? undefined : toPoisha(Number(d.deposit) || 0) });

export const drivers = createApiCollection<Driver>('drivers', {
  list: async (page, limit) => {
    const p = await http.get<Page<DriverDto>>('/drivers', { page, limit });
    return { ...p, items: p.items.map(driverOf) };
  },
  create: async (row) => driverOf(await http.post<DriverDto>('/drivers', driverBody(row))),
  update: async (id, patch) => driverOf(await http.patch<DriverDto>(`/drivers/${id}`, driverBody(patch))),
  remove: (id) => http.delete(`/drivers/${id}`),
});

export type Collect = { id: string; date: string; vehicleId: string; vehicle: string; driverId: string; driver: string; status: string; deposit: number | ''; expense: number | ''; deposited: boolean; remark: string; photo: string };

const collectOf = (d: CollectDto): Collect => ({ ...d, driverId: d.driverId ?? '', deposit: toTaka(d.deposit), expense: toTaka(d.expense) });
const collectBody = (c: Partial<Collect>): Partial<CreateCollectDto> => ({ ...c, status: c.status as CreateCollectDto['status'], driverId: c.driverId === undefined ? undefined : c.driverId || null, deposit: c.deposit === undefined ? undefined : toPoisha(Number(c.deposit) || 0), expense: c.expense === undefined ? undefined : toPoisha(Number(c.expense) || 0) });

export const collections = createApiCollection<Collect>('vehicle-collections', {
  list: async (page, limit) => {
    const p = await http.get<Page<CollectDto>>('/vehicle-collections', { page, limit });
    return { ...p, items: p.items.map(collectOf) };
  },
  create: async (row) => collectOf(await http.post<CollectDto>('/vehicle-collections', collectBody(row))),
  update: async (id, patch) => collectOf(await http.patch<CollectDto>(`/vehicle-collections/${id}`, collectBody(patch))),
});

export type ServiceExpense = { id: string; voucher: string; date: string; vehicleId: string; vehicle: string; type: string; amount: number | ''; paidBy: string; payStatus: string; downtime: string; mechanic: string; billNo: string; description: string; photo: string };

const serviceExpenseOf = (d: ServiceExpenseDto): ServiceExpense => ({ ...d, downtime: d.downtimeId ?? '', amount: toTaka(d.amount) });
const serviceExpenseBody = (e: Omit<ServiceExpense, 'id'>): CreateServiceExpenseDto => ({ date: e.date, vehicleId: e.vehicleId, type: e.type, amount: toPoisha(Number(e.amount) || 0), paidBy: e.paidBy as CreateServiceExpenseDto['paidBy'], payStatus: e.payStatus as CreateServiceExpenseDto['payStatus'], downtimeId: e.downtime || null, mechanic: e.mechanic, billNo: e.billNo, description: e.description, photo: e.photo });

export const serviceExpenses = createApiCollection<ServiceExpense>('vehicle-expenses', {
  list: async (page, limit) => {
    const p = await http.get<Page<ServiceExpenseDto>>('/vehicle-expenses', { page, limit });
    return { ...p, items: p.items.map(serviceExpenseOf) };
  },
  create: async (row) => serviceExpenseOf(await http.post<ServiceExpenseDto>('/vehicle-expenses', serviceExpenseBody(row))),
  remove: (id) => http.delete(`/vehicle-expenses/${id}`),
});

export type Downtime = { id: string; vehicleId: string; vehicle: string; driver: string; from: string; restarted: string; type: string; reason: string; loss: number | ''; note: string; photo: string };

const downtimeOf = (d: DowntimeDto): Downtime => ({ ...d, loss: toTaka(d.loss) });
const downtimeBody = (d: Partial<Downtime>): Partial<CreateDowntimeDto> => ({ ...d, type: d.type as CreateDowntimeDto['type'], loss: d.loss === undefined ? undefined : toPoisha(Number(d.loss) || 0) });

export const downtimes = createApiCollection<Downtime>('vehicle-downtimes', {
  list: async (page, limit) => {
    const p = await http.get<Page<DowntimeDto>>('/vehicle-downtimes', { page, limit });
    return { ...p, items: p.items.map(downtimeOf) };
  },
  create: async (row) => downtimeOf(await http.post<DowntimeDto>('/vehicle-downtimes', downtimeBody(row))),
  update: async (id, patch) => downtimeOf(await http.patch<DowntimeDto>(`/vehicle-downtimes/${id}`, downtimeBody(patch))),
  remove: (id) => http.delete(`/vehicle-downtimes/${id}`),
});

export type CylinderSetup = { id: string; station: string; regNo: string; address: string; phone1: string; phone2: string; phone3: string; email: string; prefix: string; padding: number | ''; pressure: number | ''; seconds: number | ''; peLimit: number | ''; retestMonths: number | ''; testedBy: string; approvedBy: string; testerPrint: string; approverPrint: string };

const cylinderSetupOf = (d: CylinderSetupDto): CylinderSetup => ({ id: 'cylinder-setup', ...d });
const cylinderSetupBody = (s: Partial<CylinderSetup>): CylinderSetupDto => ({
  station: s.station ?? '', regNo: s.regNo ?? '', address: s.address ?? '', phone1: s.phone1 ?? '', phone2: s.phone2 ?? '', phone3: s.phone3 ?? '', email: s.email ?? '',
  prefix: s.prefix ?? 'SRC-', padding: n(s.padding) || 8, pressure: n(s.pressure) || 4500, seconds: n(s.seconds) || 30, peLimit: n(s.peLimit) || 10, retestMonths: n(s.retestMonths) || 24,
  testedBy: s.testedBy ?? '', approvedBy: s.approvedBy ?? '', testerPrint: s.testerPrint ?? '', approverPrint: s.approverPrint ?? '',
});

export const cylinderSetups = createApiCollection<CylinderSetup>('cylinder-setup', {
  list: async () => {
    const setup = await http.get<CylinderSetupDto | null>('/cylinder-setup');
    return { items: setup ? [cylinderSetupOf(setup)] : [], pages: 1 };
  },
  create: async (row) => cylinderSetupOf(await http.put<CylinderSetupDto>('/cylinder-setup', cylinderSetupBody(row))),
  update: async (_id, patch) => cylinderSetupOf(await http.put<CylinderSetupDto>('/cylinder-setup', cylinderSetupBody(patch))),
});

export type CylinderTest = {
  id: string;
  cert: string;
  refNo: string;
  date: string;
  serial: string;
  owner: string;
  ownerPhone: string;
  cylinderNo: string;
  size: string;
  vehicleNo: string;
  pressure: number | '';
  seconds: number | '';
  peLimit: number | '';
  actual: number | '';
  totalExp: number | '';
  permExp: number | '';
  elastic: number | '';
  percent: number | '';
  result: string;
  next: string;
  steam: boolean;
  remark: string;
  testedBy: string;
  approvedBy: string;
  scan: string;
};

const cylinderTestOf = (d: CylinderTestDto): CylinderTest => ({
  id: d.id, cert: d.cert, refNo: d.refNo, date: d.date, serial: d.serial, owner: d.owner, ownerPhone: d.ownerPhone, cylinderNo: d.cylinderNo, size: d.size, vehicleNo: d.vehicleNo,
  pressure: d.pressure, seconds: d.seconds, peLimit: d.peLimit, actual: d.actual, totalExp: d.totalExp ?? '', permExp: d.permExp ?? '', elastic: d.elastic ?? '', percent: d.percent ?? '',
  result: d.result, next: d.next, steam: d.steam, remark: d.remark, testedBy: d.testedBy, approvedBy: d.approvedBy, scan: d.scan,
});
const cylinderTestBody = (t: Partial<CylinderTest>): CreateCylinderTestDto => ({
  refNo: t.refNo ?? '', date: String(t.date ?? ''), serial: t.serial ?? '', owner: t.owner ?? '', ownerPhone: t.ownerPhone ?? '', cylinderNo: t.cylinderNo ?? '', size: t.size ?? '', vehicleNo: t.vehicleNo ?? '',
  pressure: n(t.pressure), seconds: n(t.seconds), peLimit: n(t.peLimit), actual: n(t.actual),
  totalExp: t.totalExp === '' || t.totalExp === undefined ? null : n(t.totalExp), permExp: t.permExp === '' || t.permExp === undefined ? null : n(t.permExp),
  steam: t.steam ?? true, remark: t.remark ?? '', testedBy: t.testedBy ?? '', approvedBy: t.approvedBy ?? '', scan: t.scan ?? '',
});

export const cylinderTests = createApiCollection<CylinderTest>('cylinder-tests', {
  list: async (page, limit) => {
    const p = await http.get<Page<CylinderTestDto>>('/cylinder-tests', { page, limit });
    return { ...p, items: p.items.map(cylinderTestOf) };
  },
  create: async (row) => cylinderTestOf(await http.post<CylinderTestDto>('/cylinder-tests', cylinderTestBody(row))),
  remove: (id) => http.delete(`/cylinder-tests/${id}`),
});

/** One item counted by hand on a day, against what the system says. Nothing here changes the stock. */
export type StockAuditLine = StockAuditDto;
export const stockAudits = createApiCollection<StockAuditLine>('stock-audits', {
  list: (page, limit) => http.get<Page<StockAuditDto>>('/stock-audits', { page, limit }),
  create: (row) => http.post<StockAuditDto>('/stock-audits', { date: row.date, productId: row.productId, physical: row.physical }),
  update: (id, patch) => http.patch<StockAuditDto>(`/stock-audits/${id}`, { physical: patch.physical ?? 0 }),
  remove: (id) => http.delete(`/stock-audits/${id}`),
});
