import type { Doc, DocKind } from '@/features/trade';
import { formatDate, formatFixed, formatNumber } from '@/shared/lib/format';
import { byEmployee, clients, damaged, documents, groupNames, items, transfers, type Range, type Rows } from './reports-data';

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
};
