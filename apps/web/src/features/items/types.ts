import type { ItemGroupKind, LabelDesignDto } from '@easypos/shared';

export type NamedKind = ItemGroupKind;

/** A category, department, company or unit: something an item belongs to. */
export interface Named {
  id: string;
  name: string;
}

/** An item as the screens use it: prices in taka (the API keeps whole poisha). */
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
  /** Worked out by the server from the stock movements. */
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

export type FlagName = 'active' | 'expireDate' | 'boxOrPack' | 'warranty' | 'nonCountStock' | 'imei' | 'yard' | 'vehicle' | 'color';

/** What the Add Item form holds before it is saved. */
export interface ItemDraft {
  code: string;
  name: string;
  description: string;
  categoryId: string;
  companyId: string;
  departmentId: string;
  unitId: string;
  purchasePrice: number;
  salesPrice: number;
  wholesalePrice: number;
  active: boolean;
  expireDate: boolean;
  boxOrPack: boolean;
  warranty: boolean;
  nonCountStock: boolean;
  imei: boolean;
  yard: boolean;
  vehicle: boolean;
  color: boolean;
}

export type LabelDesign = LabelDesignDto;
