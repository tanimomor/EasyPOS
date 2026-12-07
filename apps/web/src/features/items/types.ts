export type NamedKind = 'category' | 'department' | 'company' | 'unit';

/** A category, department, company or unit: something an item belongs to. */
export interface Named {
  id: string;
  name: string;
}

export interface Item {
  id: string;
  code: string;
  name: string;
  description: string;
  categoryId: string;
  departmentId: string;
  companyId: string;
  unitId: string;
  purchasePrice: number;
  salesPrice: number;
  wholesalePrice: number;
  stock: number;
  active: boolean;
  expireDate: boolean;
  boxOrPack: boolean;
  warranty: boolean;
  nonCountStock: boolean;
  imei: boolean;
  yard: boolean;
  vehicle: boolean;
  color: boolean;
  /** Who entered it. */
  entry: string;
}

export interface ImeiRecord {
  id: string;
  isUsed: boolean;
  serial: string;
  itemCode: string;
  purchaseInvoice: string;
  purchaseReturn: string;
  salesInvoice: string;
  salesReturn: string;
  damageInvoice: string;
}

export interface BarcodeChange {
  id: string;
  itemCode: string;
  itemName: string;
  firstCode: string;
  previousCode: string;
  newCode: string;
  entryBy: string;
  branch: string;
}

export interface Transfer {
  id: string;
  invoiceNo: string;
  date: string;
  remarks: string;
  fromItemId: string;
  toItemId: string;
  outQty: number;
  outPrice: number;
  inQty: number;
  inPrice: number;
}

export interface DiscountOffer {
  id: string;
  refNo: string;
  fromDate: string;
  toDate: string;
  type: 'item' | 'value';
  itemId: string | null;
  percent: number;
  amount: number;
}

export interface LabelDesign {
  lines: { department: boolean; branch: boolean; name: boolean; price: boolean; footer: boolean };
  fontSize: { department: number; branch: number; name: number; price: number; code: number; footer: number };
  branchName: string;
}
