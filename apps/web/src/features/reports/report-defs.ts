import type { Doc, DocKind } from '@/features/trade';
import { formatDate, formatFixed, formatNumber } from '@/shared/lib/format';
import {
  assets,
  attendance,
  bankAccounts,
  byEmployee,
  cashTransfers,
  clientMoney,
  clients,
  damaged,
  documents,
  groupNames,
  honoraria,
  itemWise,
  items,
  otherBills,
  pendingChecks,
  salaryPayments,
  salarySettings,
  shopVisits,
  transfers,
  utilityDocs,
  vouchers,
  warranties,
  type Range,
  type Rows,
} from './reports-data';

export interface ReportColumn {
  header: string;
  /** What the cell shows and what is printed. A number is added up in the total line when `sum` is set. */
  value: (row: never) => string | number;
  numeric?: boolean;
  money?: boolean;
  sum?: boolean;
}

export interface ReportDef {
  title: string;
  description: string;
  /** Has From and To dates; without them the report is how things stand now. */
  dated: boolean;
  columns: ReportColumn[];
  load: (range: Range) => Promise<Rows<unknown>>;
}

export const cellText = (c: ReportColumn, value: string | number) => (typeof value === 'string' ? value : c.money ? formatFixed(value) : formatNumber(value));

const col = <T>(header: string, value: (row: T) => string | number, more: Partial<ReportColumn> = {}): ReportColumn => ({ header, value: value as ReportColumn['value'], ...more });
const money = <T>(header: string, value: (row: T) => number, sum = true) => col<T>(header, value, { numeric: true, money: true, sum });
const count = <T>(header: string, value: (row: T) => number, sum = true) => col<T>(header, value, { numeric: true, sum });

const pieces = (d: Doc) => d.lines.reduce((a, l) => a + l.qty + l.damageQty, 0);

const documentReport = (kind: DocKind, title: string, party: 'Customer' | 'Supplier', more: ReportColumn[]): ReportDef => ({
  title,
  description: `All ${title.replace(' Report', '').toLowerCase()} records between two dates`,
  dated: true,
  columns: [
    col<Doc>('Date', (d) => formatDate(d.date)),
    col<Doc>('Invoice No', (d) => d.invoiceNo),
    col<Doc>(party, (d) => d.clientName),
    count<Doc>('Qty', pieces),
    money<Doc>('Total', (d) => d.total),
    ...more,
    col<Doc>('Entry', (d) => d.entry),
  ],
  load: (range) => documents(kind, range),
});

const settled = [money<Doc>('Discount', (d) => d.discount), money<Doc>('Net', (d) => d.net), money<Doc>('Paid', (d) => d.cash), money<Doc>('Due', (d) => d.due)];

type ItemRow = Awaited<ReturnType<typeof items>>['rows'][number] & { category: string; company: string; department: string };
const namedItems = async () => {
  const [result, names] = await Promise.all([items(), groupNames()]);
  return { ...result, rows: result.rows.map((i) => ({ ...i, category: names.category(i.categoryId), company: names.company(i.companyId), department: names.department(i.departmentId) })) };
};

type ClientRow = Awaited<ReturnType<typeof clients>>['rows'][number];
type TransferRow = Awaited<ReturnType<typeof transfers>>['rows'][number];
type EmployeeRow = ReturnType<typeof byEmployee>[number];
type DamageRow = ReturnType<typeof damaged>[number];
type ClientMoneyRow = Awaited<ReturnType<typeof clientMoney>>['rows'][number];
type ShopVisitRow = Awaited<ReturnType<typeof shopVisits>>['rows'][number];
type SalaryPaymentRow = Awaited<ReturnType<typeof salaryPayments>>['rows'][number];
type SalarySettingRow = Awaited<ReturnType<typeof salarySettings>>['rows'][number];
type AttendanceRow = Awaited<ReturnType<typeof attendance>>['rows'][number];
type BankRow = Awaited<ReturnType<typeof bankAccounts>>['rows'][number];
type PendingCheckRow = Awaited<ReturnType<typeof pendingChecks>>['rows'][number];
type AssetRow = Awaited<ReturnType<typeof assets>>['rows'][number];
type WarrantyRow = Awaited<ReturnType<typeof warranties>>['rows'][number];
type OtherBillRow = Awaited<ReturnType<typeof otherBills>>['rows'][number];
type ItemWiseRow = Awaited<ReturnType<typeof itemWise>>['rows'][number];
type VoucherRow = Awaited<ReturnType<typeof vouchers>>['rows'][number];
type UtilityDocRow = Awaited<ReturnType<typeof utilityDocs>>['rows'][number];
type HonorariumRow = Awaited<ReturnType<typeof honoraria>>['rows'][number];
type CashTransferRow = Awaited<ReturnType<typeof cashTransfers>>['rows'][number];

export const REPORTS: Record<string, ReportDef> = {
  items: {
    title: 'Item Report',
    description: 'Every item with its group and prices',
    dated: false,
    columns: [
      col<ItemRow>('Code', (i) => i.code),
      col<ItemRow>('Item Name', (i) => i.name),
      col<ItemRow>('Category', (i) => i.category),
      col<ItemRow>('Department', (i) => i.department),
      col<ItemRow>('Company', (i) => i.company),
      money<ItemRow>('Purchase Price', (i) => i.purchasePrice, false),
      money<ItemRow>('Sales Price', (i) => i.salesPrice, false),
      money<ItemRow>('Wholesale Price', (i) => i.wholesalePrice, false),
      count<ItemRow>('Stock', (i) => i.stock),
    ],
    load: namedItems,
  },
  stock: {
    title: 'Stock Report',
    description: 'What is in stock now, and what it is worth at the present prices',
    dated: false,
    columns: [
      col<ItemRow>('Code', (i) => i.code),
      col<ItemRow>('Item Name', (i) => i.name),
      col<ItemRow>('Category', (i) => i.category),
      count<ItemRow>('Stock', (i) => i.stock),
      money<ItemRow>('Purchase Price', (i) => i.purchasePrice, false),
      money<ItemRow>('Value (Purchase)', (i) => i.stock * i.purchasePrice),
      money<ItemRow>('Value (Sales)', (i) => i.stock * i.salesPrice),
    ],
    load: namedItems,
  },
  clients: {
    title: 'Client Report',
    description: 'Customers and suppliers: what they owe the shop (Receivable) and what the shop owes them (Payable)',
    dated: false,
    columns: [
      col<ClientRow>('Client ID', (c) => c.code),
      col<ClientRow>('Name', (c) => c.name),
      col<ClientRow>('Type', (c) => c.type),
      col<ClientRow>('Mobile', (c) => c.mobile),
      col<ClientRow>('Address', (c) => c.address),
      money<ClientRow>('Credit Limit', (c) => c.creditLimit, false),
      money<ClientRow>('Receivable', (c) => Math.max(0, c.balance)),
      money<ClientRow>('Payable', (c) => Math.max(0, -c.balance)),
    ],
    load: clients,
  },
  sales: documentReport('sale', 'Sales Report', 'Customer', settled),
  'sales-return': documentReport('sales-return', 'Sales Return Report', 'Customer', settled),
  purchase: documentReport('purchase', 'Purchase Report', 'Supplier', settled),
  'purchase-return': documentReport('purchase-return', 'Purchase Return Report', 'Supplier', settled),
  transfer: {
    title: 'Transfer Report',
    description: 'Items turned into other items',
    dated: true,
    columns: [
      col<TransferRow>('Date', (t) => formatDate(t.date)),
      col<TransferRow>('Invoice No', (t) => t.invoiceNo),
      col<TransferRow>('From Item', (t) => `${t.fromCode} · ${t.fromName}`),
      count<TransferRow>('Out Qty', (t) => t.outQty),
      col<TransferRow>('To Item', (t) => `${t.toCode} · ${t.toName}`),
      count<TransferRow>('In Qty', (t) => t.inQty),
      col<TransferRow>('Entry', (t) => t.entry),
    ],
    load: transfers,
  },
  employee: {
    title: 'Employee Sales Report',
    description: 'Sales added up by the employee chosen on them',
    dated: true,
    columns: [
      col<EmployeeRow>('Employee', (e) => e.employee),
      count<EmployeeRow>('Invoices', (e) => e.invoices),
      count<EmployeeRow>('Qty', (e) => e.qty),
      money<EmployeeRow>('Net', (e) => e.net),
      money<EmployeeRow>('Due', (e) => e.due),
    ],
    load: async (range) => {
      const sales = await documents('sale', range);
      return { rows: byEmployee(sales.rows), cut: sales.cut };
    },
  },
  damage: {
    title: 'Damage Report',
    description: 'Damaged pieces written on sales and purchase returns',
    dated: true,
    columns: [
      col<DamageRow>('Date', (d) => formatDate(d.date)),
      col<DamageRow>('Invoice No', (d) => d.invoiceNo),
      col<DamageRow>('From', (d) => d.from),
      col<DamageRow>('Name', (d) => d.party),
      col<DamageRow>('Code', (d) => d.code),
      col<DamageRow>('Item Name', (d) => d.name),
      count<DamageRow>('Damage Qty', (d) => d.qty),
      money<DamageRow>('Amount', (d) => d.amount),
    ],
    load: async (range) => {
      const [fromSales, fromPurchases] = await Promise.all([documents('sales-return', range), documents('purchase-return', range)]);
      return { rows: damaged([...fromSales.rows, ...fromPurchases.rows]), cut: fromSales.cut || fromPurchases.cut };
    },
  },
  'client-payment': {
    title: 'Client Payment Report',
    description: 'Money paid to clients between two dates',
    dated: true,
    columns: [
      col<ClientMoneyRow>('Date', (d) => formatDate(d.date)),
      col<ClientMoneyRow>('Invoice No', (d) => d.invoiceNo),
      col<ClientMoneyRow>('Client', (d) => d.clientName),
      col<ClientMoneyRow>('Mobile', (d) => d.mobile),
      col<ClientMoneyRow>('Pay Mode', (d) => d.payMode),
      money<ClientMoneyRow>('Amount', (d) => d.amount),
      money<ClientMoneyRow>('Discount', (d) => d.discount),
      col<ClientMoneyRow>('Remarks', (d) => d.remarks),
      col<ClientMoneyRow>('Entry', (d) => d.entry),
    ],
    load: (range) => clientMoney('payment', range),
  },
  'client-receive': {
    title: 'Client Receive Report',
    description: 'Money received from clients between two dates',
    dated: true,
    columns: [
      col<ClientMoneyRow>('Date', (d) => formatDate(d.date)),
      col<ClientMoneyRow>('Invoice No', (d) => d.invoiceNo),
      col<ClientMoneyRow>('Client', (d) => d.clientName),
      col<ClientMoneyRow>('Mobile', (d) => d.mobile),
      col<ClientMoneyRow>('Pay Mode', (d) => d.payMode),
      money<ClientMoneyRow>('Amount', (d) => d.amount),
      money<ClientMoneyRow>('Discount', (d) => d.discount),
      col<ClientMoneyRow>('Remarks', (d) => d.remarks),
      col<ClientMoneyRow>('Entry', (d) => d.entry),
    ],
    load: (range) => clientMoney('receive', range),
  },
  'shop-visit': {
    title: 'Shop Visit Report',
    description: 'Visits to the shop and the follow-ups they need, between two dates',
    dated: true,
    columns: [
      col<ShopVisitRow>('Visit Date', (d) => formatDate(d.visitDate)),
      col<ShopVisitRow>('Type', (d) => d.clientType),
      col<ShopVisitRow>('Name', (d) => d.name),
      col<ShopVisitRow>('Mobile', (d) => d.mobile),
      col<ShopVisitRow>('Visited By', (d) => d.visitedBy),
      col<ShopVisitRow>('Follow Up', (d) => (d.followUp ? formatDate(d.followUp) : '')),
      col<ShopVisitRow>('Purpose', (d) => d.purpose),
      col<ShopVisitRow>('Remarks', (d) => d.remarks),
    ],
    load: shopVisits,
  },
  'salary-payment': {
    title: 'Salary Payment Report',
    description: 'Salary paid to employees between two dates',
    dated: true,
    columns: [
      col<SalaryPaymentRow>('Date', (d) => formatDate(d.date)),
      col<SalaryPaymentRow>('Invoice', (d) => d.invoice),
      col<SalaryPaymentRow>('Employee', (d) => d.employeeName),
      col<SalaryPaymentRow>('Mobile', (d) => d.mobile),
      col<SalaryPaymentRow>('Pay Mode', (d) => d.payMode),
      money<SalaryPaymentRow>('Amount', (d) => d.amount),
      col<SalaryPaymentRow>('Note', (d) => d.note),
    ],
    load: salaryPayments,
  },
  attendance: {
    title: 'Attendance Report',
    description: 'Present, absent and leave marks between two dates',
    dated: true,
    columns: [
      col<AttendanceRow>('Date', (d) => formatDate(d.date)),
      col<AttendanceRow>('Employee', (d) => d.employee),
      col<AttendanceRow>('Mark', (d) => ({ P: 'Present', A: 'Absent', L: 'Leave' })[d.mark]),
    ],
    load: attendance,
  },
  'salary-settings': {
    title: 'Employee Salary Settings Report',
    description: 'Salary settings worked out for employees, between two dates',
    dated: true,
    columns: [
      col<SalarySettingRow>('Date', (d) => formatDate(d.date)),
      col<SalarySettingRow>('Month', (d) => d.month),
      col<SalarySettingRow>('Employee', (d) => (d.all ? 'All' : d.employeeName)),
      col<SalarySettingRow>('Designation', (d) => d.designation),
      money<SalarySettingRow>('Basic', (d) => d.basic),
      money<SalarySettingRow>('OT Amount', (d) => d.overTimeAmount),
      money<SalarySettingRow>('Absent Amount', (d) => d.absentAmount),
      money<SalarySettingRow>('Total Salary', (d) => d.totalSalary),
      money<SalarySettingRow>('Grand Total', (d) => d.grandTotal),
    ],
    load: salarySettings,
  },
  bank: {
    title: 'Bank Report',
    description: 'Every bank/cash account and its balance now',
    dated: false,
    columns: [
      col<BankRow>('Account Name', (d) => d.accountName),
      col<BankRow>('Account No', (d) => d.accountNo),
      col<BankRow>('Type', (d) => d.type),
      col<BankRow>('Mobile', (d) => d.mobile),
      money<BankRow>('Opening', (d) => d.opening, false),
      money<BankRow>('Balance', (d) => d.balance),
    ],
    load: bankAccounts,
  },
  'pending-cheque': {
    title: 'Pending Cheque Report',
    description: 'Cheques received or given and still pending, between two dates',
    dated: true,
    columns: [
      col<PendingCheckRow>('Date', (d) => formatDate(d.date)),
      col<PendingCheckRow>('Name', (d) => d.name),
      col<PendingCheckRow>('Mobile', (d) => d.mobile),
      col<PendingCheckRow>('Cheque No', (d) => d.checkNo),
      col<PendingCheckRow>('Issue Date', (d) => formatDate(d.issueDate)),
      col<PendingCheckRow>('Type', (d) => d.type),
      money<PendingCheckRow>('Amount', (d) => d.amount),
    ],
    load: pendingChecks,
  },
  asset: {
    title: 'Asset Report',
    description: 'The asset register, bought between two dates, with its book value today',
    dated: true,
    columns: [
      col<AssetRow>('Code', (d) => d.code),
      col<AssetRow>('Asset Name', (d) => d.name),
      col<AssetRow>('Category', (d) => d.category),
      count<AssetRow>('Qty', (d) => d.qty, false),
      col<AssetRow>('Purchase Date', (d) => formatDate(d.purchaseDate)),
      col<AssetRow>('Status', (d) => d.status),
      money<AssetRow>('Cost', (d) => d.cost),
      money<AssetRow>('Book Value', (d) => d.bookValue),
    ],
    load: assets,
  },
  warranty: {
    title: 'Warranty Report',
    description: 'Warranty jobs received between two dates',
    dated: true,
    columns: [
      col<WarrantyRow>('WID', (d) => d.wid),
      col<WarrantyRow>('Date', (d) => formatDate(d.date)),
      col<WarrantyRow>('Customer', (d) => d.customer),
      col<WarrantyRow>('Mobile', (d) => d.mobile),
      col<WarrantyRow>('Item', (d) => d.item),
      col<WarrantyRow>('Serial', (d) => d.serial),
      col<WarrantyRow>('Status', (d) => d.status),
      col<WarrantyRow>('Supplier', (d) => d.supplier),
      money<WarrantyRow>('Total', (d) => d.total),
      money<WarrantyRow>('Paid', (d) => d.paid),
    ],
    load: warranties,
  },
  'others-bill': {
    title: 'Others Bill Report',
    description: 'Other bills raised between two dates',
    dated: true,
    columns: [
      col<OtherBillRow>('Invoice', (d) => d.invoice),
      col<OtherBillRow>('Date', (d) => formatDate(d.date)),
      col<OtherBillRow>('Name', (d) => d.name),
      col<OtherBillRow>('Mobile', (d) => d.mobile),
      col<OtherBillRow>('Remarks', (d) => d.remarks),
      money<OtherBillRow>('Total', (d) => d.total),
      money<OtherBillRow>('Cash', (d) => d.cash),
      money<OtherBillRow>('Due', (d) => d.due),
    ],
    load: otherBills,
  },
  'item-wise-income': {
    title: 'Item Wise Income Report',
    description: 'Income tied to one item and client, between two dates',
    dated: true,
    columns: [
      col<ItemWiseRow>('Invoice', (d) => d.invoice),
      col<ItemWiseRow>('Date', (d) => formatDate(d.date)),
      col<ItemWiseRow>('Client', (d) => d.clientName),
      col<ItemWiseRow>('Item', (d) => d.itemName),
      col<ItemWiseRow>('Mode', (d) => d.mode),
      money<ItemWiseRow>('Amount', (d) => d.amount),
      money<ItemWiseRow>('Discount', (d) => d.discount),
      col<ItemWiseRow>('Remarks', (d) => d.remarks),
    ],
    load: (range) => itemWise('income', range),
  },
  'item-wise-expense': {
    title: 'Item Wise Expense Report',
    description: 'Expense tied to one item and client, between two dates',
    dated: true,
    columns: [
      col<ItemWiseRow>('Invoice', (d) => d.invoice),
      col<ItemWiseRow>('Date', (d) => formatDate(d.date)),
      col<ItemWiseRow>('Client', (d) => d.clientName),
      col<ItemWiseRow>('Item', (d) => d.itemName),
      col<ItemWiseRow>('Mode', (d) => d.mode),
      money<ItemWiseRow>('Amount', (d) => d.amount),
      money<ItemWiseRow>('Discount', (d) => d.discount),
      col<ItemWiseRow>('Remarks', (d) => d.remarks),
    ],
    load: (range) => itemWise('expense', range),
  },
  income: {
    title: 'Income Report',
    description: 'Income vouchers between two dates',
    dated: true,
    columns: [
      col<VoucherRow>('Invoice', (d) => d.invoice),
      col<VoucherRow>('Date', (d) => formatDate(d.date)),
      col<VoucherRow>('Items', (d) => d.itemNames),
      col<VoucherRow>('Pay Type', (d) => d.payType),
      col<VoucherRow>('Note', (d) => d.note),
      money<VoucherRow>('Total', (d) => d.total),
    ],
    load: (range) => vouchers('income', range),
  },
  expense: {
    title: 'Expense Report',
    description: 'Expense vouchers between two dates',
    dated: true,
    columns: [
      col<VoucherRow>('Invoice', (d) => d.invoice),
      col<VoucherRow>('Date', (d) => formatDate(d.date)),
      col<VoucherRow>('Items', (d) => d.itemNames),
      col<VoucherRow>('Pay Type', (d) => d.payType),
      col<VoucherRow>('Note', (d) => d.note),
      money<VoucherRow>('Total', (d) => d.total),
    ],
    load: (range) => vouchers('expense', range),
  },
  quotation: {
    title: 'Quotation Report',
    description: 'Quotations given between two dates',
    dated: true,
    columns: [
      col<UtilityDocRow>('Invoice', (d) => d.invoice),
      col<UtilityDocRow>('Date', (d) => formatDate(d.date)),
      col<UtilityDocRow>('Client', (d) => d.clientName),
      col<UtilityDocRow>('Mobile', (d) => d.mobile),
      count<UtilityDocRow>('Qty', (d) => d.totalQty, false),
      money<UtilityDocRow>('Total', (d) => d.total),
      money<UtilityDocRow>('Net', (d) => d.net),
      money<UtilityDocRow>('Due', (d) => d.due),
    ],
    load: (range) => utilityDocs('quotation', range),
  },
  chalan: {
    title: 'Chalan Report',
    description: 'Delivery chalans between two dates',
    dated: true,
    columns: [
      col<UtilityDocRow>('Invoice', (d) => d.invoice),
      col<UtilityDocRow>('Date', (d) => formatDate(d.date)),
      col<UtilityDocRow>('Client', (d) => d.clientName),
      col<UtilityDocRow>('Mobile', (d) => d.mobile),
      count<UtilityDocRow>('Qty', (d) => d.totalQty, false),
      money<UtilityDocRow>('Total', (d) => d.total),
    ],
    load: (range) => utilityDocs('chalan', range),
  },
  honorarium: {
    title: 'Honorarium Report',
    description: 'Honoraria paid to employees between two dates',
    dated: true,
    columns: [
      col<HonorariumRow>('Invoice', (d) => d.invoice),
      col<HonorariumRow>('Date', (d) => formatDate(d.date)),
      col<HonorariumRow>('Employee', (d) => d.employeeName),
      col<HonorariumRow>('Remarks', (d) => d.remarks),
      money<HonorariumRow>('Total', (d) => d.total),
    ],
    load: honoraria,
  },
  'cash-transfer': {
    title: 'Cash Transfer Report',
    description: 'Cash moved between registers, between two dates',
    dated: true,
    columns: [
      col<CashTransferRow>('Invoice', (d) => d.invoice),
      col<CashTransferRow>('Date', (d) => formatDate(d.date)),
      col<CashTransferRow>('From', (d) => d.fromBranch),
      col<CashTransferRow>('To', (d) => d.toBranch),
      money<CashTransferRow>('Amount', (d) => d.amount),
    ],
    load: cashTransfers,
  },
};
