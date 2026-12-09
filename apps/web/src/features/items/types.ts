import type { ItemGroupKind, LabelDesignDto } from '@easypos/shared';

export type NamedKind = ItemGroupKind;

/** A category, department, company or unit: something an item belongs to. */
export interface Named {
  id: string;
  name: string;
  /** A sub category: the category it is in. */
  parentId?: string | null;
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
  /** Empty when none. */
  subcategoryId: string;
  /** "Purchase From". Empty when none. */
  supplierId: string;
  purchasePrice: number;
  salesPrice: number;
  wholesalePrice: number;
  /** Empty when there is no picture. */
  imageUrl: string;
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
  subcategoryId: string;
  supplierId: string;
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
  imageUrl: string;
}

export type LabelDesign = LabelDesignDto;
