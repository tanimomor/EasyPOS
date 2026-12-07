import type { BarcodeChange, ImeiRecord, Item, LabelDesign, Named } from './types';

const named = (prefix: string, names: string[]): Named[] => names.map((name, i) => ({ id: `${prefix}${i + 1}`, name }));

export const CATEGORIES = named('cat', [
  'Perfume', 'Shirt', 'Accessories', 'Toner', 'Face Cream', 'Food', 'AC', 'Battery', 'Photo', 'Paper', 'Stationary', 'Chemical', 'Processor',
  'CC Camera', 'Electronics', 'Baby', 'UPS Battery', 'Wire Cable', 'Mobile Accessories', 'Water', 'Feed', 'জুতা',
]);
export const DEPARTMENTS = named('dep', ['Cosmetics', 'Accessories', 'Food', 'Electronic device', 'Wire Cable', 'Mobile Accessories', 'Stationery', 'Battery', 'Vehicles', 'Home made']);
export const COMPANIES = named('com', ['Apple', 'ANKER', 'Oramio', 'INTEL', 'Uniview', 'Toshiba', 'Hikvision', 'Windows', 'CP', 'Jamuna', 'Bashundhara', 'Duranta', 'A4Tech', 'Walton']);
export const UNITS = named('unit', ['Pcs', 'Piece', 'Pair', 'Carton', 'Bottle', 'Packet', 'Liter', 'Ton', 'Box', 'Bag']);

const id = (list: Named[], name: string) => list.find((n) => n.name === name)!.id;

type Row = [code: string, name: string, purchase: number, sales: number, category: string, department: string, entry: string, extra?: Partial<Item>];

/** The first ten rows are the ones in the Product List design; the rest are made up to fill the pages. */
const ROWS: Row[] = [
  ['8904006307359', 'W/S B.Spray Bronze 120ml', 383, 531, 'Perfume', 'Cosmetics', 'Demo'],
  ['I126183', 'T Shirt Polo', 590, 1250, 'Shirt', 'Accessories', 'Amzad'],
  ['8904006307427', 'W/S Code B.Spray Gold 120ml', 350, 531, 'Perfume', 'Cosmetics', 'Demo'],
  ['I1218181', 'Walton Led Light', 50, 60, 'Accessories', 'Electronic device', 'Demo'],
  ['8809416470009', 'Cosrx Snail 96 Mucin Power 100ml', 1150, 2300, 'Toner', 'Cosmetics', 'Demo'],
  ['8904006307397', 'Wild Stone B.Mist Chrome 120ml', 350, 531, 'Perfume', 'Cosmetics', 'Demo'],
  ['6281006566989', 'Glow & Lovey UAE 100g', 520, 650, 'Face Cream', 'Cosmetics', 'Demo'],
  ['I1218177', 'cake', 400, 500, 'Food', 'Food', 'Demo'],
  ['I1218176', 'chocolate cake', 400, 680, 'Food', 'Food', 'Demo'],
  ['I1258175', 'Abid', 100, 120, 'AC', 'Accessories', 'Amzad.5'],
  ['I2588018', 'Nagra-ADC', 80, 95, 'Electronics', 'Electronic device', 'Demo', { stock: -1 }],
  ['I126125', 'Photo Album IV', 150, 200, 'Photo', 'Stationery', 'Demo', { stock: -1 }],
  ['I2589418', 'A4Tech Keybord', 450, 520, 'Electronics', 'Electronic device', 'Amzad', { stock: 0, imei: true }],
  ['I2580418', '6001-LLU-Japan', 300, 340, 'Mobile Accessories', 'Mobile Accessories', 'Demo', { stock: 0 }],
  ['I265218', '3pices', 60, 80, 'Food', 'Food', 'Demo', { stock: 0 }],
  ['I2650101', 'BSRM 10MM Ms road', 83, 90, 'Chemical', 'Vehicles', 'Amzad.5', { stock: 7730 }],
  ['I2650102', 'UTP Cable Per Meter', 32, 38, 'Wire Cable', 'Wire Cable', 'Demo', { stock: 1282 }],
  ['I2650103', 'PVC', 20, 26, 'Wire Cable', 'Wire Cable', 'Demo', { stock: 796 }],
  ['I2650104', 'Brawler Feed', 80, 95, 'Feed', 'Food', 'Demo', { stock: 760 }],
  ['I2650105', 'Sum 500ml Water', 28, 35, 'Water', 'Food', 'Demo', { stock: 684 }],
  ['I2650106', 'Mum Drinking Water 500 ml', 28, 35, 'Water', 'Food', 'Demo'],
  ['I2650107', 'Sena Drinking Water 500ml', 27, 34, 'Water', 'Food', 'Demo'],
  ['I2650108', 'Aqua Lds pant', 540, 650, 'Shirt', 'Accessories', 'Demo'],
  ['I126127A', 'Test Expired ITem', 500, 580, 'Food', 'Food', 'Amzad.5', { expireDate: true }],
  ['I2650109', 'HP 680 Black Ink', 650, 780, 'Electronics', 'Electronic device', 'Demo'],
  ['I2650110', 'Dell P2422H Monitor', 18500, 21000, 'Electronics', 'Electronic device', 'Demo', { warranty: true }],
  ['I2650111', 'USB-C Cable 2m', 120, 190, 'Mobile Accessories', 'Mobile Accessories', 'Demo'],
  ['I2650112', 'Fury 16GB DDR4 3200', 3600, 4200, 'Electronics', 'Electronic device', 'Demo', { warranty: true }],
  ['I2650113', '980 NVMe SSD 1TB', 9800, 11200, 'Electronics', 'Electronic device', 'Demo', { warranty: true }],
  ['I2650114', 'Archer C6 Router', 2400, 2900, 'Electronics', 'Electronic device', 'Demo', { warranty: true }],
  ['I2650115', 'Intel Core i5 10GEN Processor', 14500, 16500, 'Processor', 'Electronic device', 'Amzad', { warranty: true }],
  ['I2650116', 'CC Camera 2MP Dome', 1900, 2400, 'CC Camera', 'Electronic device', 'Demo', { warranty: true }],
  ['I2650117', 'UPS Battery 12V 7Ah', 1250, 1500, 'UPS Battery', 'Battery', 'Demo', { warranty: true }],
  ['I2650118', 'A4 Paper 500 sheets', 480, 560, 'Paper', 'Stationery', 'Demo'],
  ['I2650119', 'Baby Lotion 200ml', 260, 340, 'Baby', 'Cosmetics', 'Demo', { expireDate: true }],
  ['I2650120', 'Baby Powder 150g', 180, 240, 'Baby', 'Cosmetics', 'Demo', { expireDate: true }],
  ['I2650121', 'Stationary Pen Box', 60, 90, 'Stationary', 'Stationery', 'Demo'],
  ['I2650122', 'Leather Shoe Pair', 1400, 1900, 'জুতা', 'Accessories', 'Demo', { color: true }],
  ['I2650123', 'Cement Bag 50kg', 520, 560, 'Chemical', 'Vehicles', 'Demo', { boxOrPack: true }],
  ['I2650124', 'Yard Cloth Roll', 90, 120, 'Shirt', 'Accessories', 'Demo', { yard: true }],
  ['I2650125', 'Smartphone 128GB', 17500, 19500, 'Mobile Accessories', 'Mobile Accessories', 'Demo', { imei: true, warranty: true }],
  ['I2650126', 'Smartphone 64GB', 12500, 13900, 'Mobile Accessories', 'Mobile Accessories', 'Demo', { imei: true, warranty: true }],
  ['I2650127', 'Old Stock Torch', 70, 90, 'Accessories', 'Accessories', 'Demo', { active: false }],
  ['I2650128', 'Discontinued Charger', 200, 260, 'Mobile Accessories', 'Mobile Accessories', 'Demo', { active: false }],
  ['I2650129', 'Rice Premium 25kg', 1450, 1600, 'Food', 'Food', 'Amzad', { nonCountStock: true }],
  ['I2650130', 'Engine Oil 4L', 1300, 1550, 'Chemical', 'Vehicles', 'Demo', { vehicle: true }],
];

export const ITEMS: Item[] = ROWS.map(([code, name, purchasePrice, salesPrice, category, department, entry, extra], i) => ({
  id: `item${i + 1}`,
  code,
  name,
  description: '',
  categoryId: id(CATEGORIES, category),
  departmentId: id(DEPARTMENTS, department),
  companyId: COMPANIES[i % COMPANIES.length]!.id,
  unitId: UNITS[i % 3]!.id,
  purchasePrice,
  salesPrice,
  wholesalePrice: Math.round((purchasePrice + salesPrice) / 2),
  stock: 20 + ((i * 7) % 60),
  active: true,
  expireDate: false,
  boxOrPack: false,
  warranty: false,
  nonCountStock: false,
  imei: false,
  yard: false,
  vehicle: false,
  color: false,
  entry,
  ...extra,
}));

/** The code the Add Item form starts with. */
export const FIRST_NEW_CODE_NUMBER = 1218185;

export const IMEIS: ImeiRecord[] = [
  ['154678978989', 'I253818', 'PU-202611.167.1058.12', 'SI-202611.350.1058.12'],
  ['5848784', 'I2580025', 'PU-202610.163.1058.12', 'SI-202611.353.1058.12'],
  ['48548748', 'I2580025', 'PU-202610.163.1058.12', 'SI-202610.340.1058.12'],
  ['4547878415', 'I2580025', 'PU-202610.163.1058.12', 'SI-202611.353.1058.12'],
  ['54547574f', 'I2580025', 'PU-202610.163.1058.12', 'SI-202610.340.1058.12'],
  ['5sd', 'I2580025', 'PU-202610.163.1058.12', ''],
  ['4857484151', 'I2580025', 'PU-202610.163.1058.12', 'SI-202610.340.1058.12'],
  ['5489784', 'I2580025', 'PU-202610.163.1058.12', ''],
  ['1111111', 'I1218132', 'PU-20269.161.18.12', 'SI-20269.318.18.12'],
  ['000000000', 'I1218132', 'PU-20269.160.18.12', ''],
  ['9999999', 'I1218132', 'PU-20269.160.18.12', ''],
  ['8888888', 'I1218132', 'PU-20269.160.18.12', ''],
  ['7777777', 'I1218132', 'PU-20269.160.18.12', ''],
  ['6666666', 'I1218132', 'PU-20269.160.18.12', ''],
  ['5555555', 'I1218132', 'PU-20269.160.18.12', ''],
  ['646456', 'I1218132', 'PU-20269.160.18.12', ''],
].map(([serial, itemCode, purchaseInvoice, salesInvoice], i) => ({
  id: `imei${i + 1}`,
  isUsed: salesInvoice !== '',
  serial: serial!,
  itemCode: itemCode!,
  purchaseInvoice: purchaseInvoice!,
  purchaseReturn: '',
  salesInvoice: salesInvoice!,
  salesReturn: '',
  damageInvoice: '',
}));

export const BARCODE_CHANGES: BarcodeChange[] = [
  ['I126127A', 'Test Expired ITem', 'I126127', 'I126127', 'I126127A', 'Amzad.5'],
  ['567654', 'Sena Drinking Water 500ml', 'I26218', 'I26218', '567654', 'Demo'],
  ['09786', 'Sum 500ml Water', '8941160004960', '09876', '09786', 'Demo'],
  ['87tyu3234567', 'Aqua Lds pant', '0016528211', 'D05FAF8957C6', '87tyu3234567', 'Demo'],
  ['6971008020809', 'Mum Drinking Water 500 ml', 'I25118', 'I25118', '6971008020809', 'Demo'],
].map(([itemCode, itemName, firstCode, previousCode, newCode, entryBy], i) => ({
  id: `bc${i + 1}`,
  itemCode: itemCode!,
  itemName: itemName!,
  firstCode: firstCode!,
  previousCode: previousCode!,
  newCode: newCode!,
  entryBy: entryBy!,
  branch: 'Main store',
}));

export const DEFAULT_LABEL_DESIGN: LabelDesign = {
  lines: { department: false, branch: true, name: true, price: true, footer: false },
  fontSize: { department: 6, branch: 12, name: 12, price: 10, code: 8, footer: 10 },
  branchName: 'Main store',
};
