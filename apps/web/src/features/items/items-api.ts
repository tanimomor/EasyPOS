import type {
  BarcodeChangeDto,
  UploadedImageDto,
  CreateDiscountDto,
  CreateTransferDto,
  DiscountDto,
  ImeiDto,
  ItemGroupDto,
  ItemGroupKind,
  LabelDesignDto,
  NextInvoiceDto,
  Page,
  ProductDto,
  ProductFlag,
  ProductStatsDto,
  TransferDto,
} from '@easypos/shared';
import { http } from '@/shared/api/http';
import { shrinkImage } from '@/shared/lib/image';
import { toPoisha, toTaka } from '@/shared/lib/money';
import type { Item, ItemDraft } from './types';

export { toPoisha, toTaka };

export const itemOf = (d: ProductDto): Item => ({
  id: d.id,
  code: d.code,
  name: d.name,
  description: d.description,
  categoryId: d.categoryId,
  departmentId: d.departmentId,
  companyId: d.companyId,
  unitId: d.unitId,
  subcategoryId: d.subcategoryId ?? '',
  supplierId: d.supplierId ?? '',
  purchasePrice: toTaka(d.purchasePrice),
  salesPrice: toTaka(d.salesPrice),
  wholesalePrice: toTaka(d.wholesalePrice),
  stock: d.stock,
  active: d.active,
  expireDate: d.expireDate,
  boxOrPack: d.boxOrPack,
  warranty: d.warranty,
  nonCountStock: d.nonCountStock,
  imei: d.imei,
  yard: d.yard,
  vehicle: d.vehicle,
  color: d.color,
  imageUrl: d.imageUrl,
  entry: d.entry,
});

const bodyOf = (draft: Omit<ItemDraft, 'code'>) => ({
  name: draft.name,
  description: draft.description,
  categoryId: draft.categoryId,
  departmentId: draft.departmentId,
  companyId: draft.companyId,
  unitId: draft.unitId,
  subcategoryId: draft.subcategoryId || null,
  supplierId: draft.supplierId || null,
  purchasePrice: toPoisha(draft.purchasePrice),
  salesPrice: toPoisha(draft.salesPrice),
  wholesalePrice: toPoisha(draft.wholesalePrice),
  active: draft.active,
  expireDate: draft.expireDate,
  boxOrPack: draft.boxOrPack,
  warranty: draft.warranty,
  nonCountStock: draft.nonCountStock,
  imei: draft.imei,
  yard: draft.yard,
  vehicle: draft.vehicle,
  color: draft.color,
  imageUrl: draft.imageUrl,
});

const pageOf = <T, U>(p: Page<T>, map: (t: T) => U): Page<U> => ({ ...p, items: p.items.map(map) });

export interface ListParams {
  page: number;
  limit: number;
  search?: string;
}

export const itemGroupsApi = {
  list: () => http.get<ItemGroupDto[]>('/item-groups'),
  create: (kind: ItemGroupKind, name: string, parentId?: string) => http.post<ItemGroupDto>('/item-groups', { kind, name, parentId: parentId ?? null }),
  rename: (id: string, name: string) => http.patch<ItemGroupDto>(`/item-groups/${id}`, { name }),
  remove: (id: string) => http.delete(`/item-groups/${id}`),
};

/** Makes the picture smaller, sends it, and gives back its address. */
export const uploadPicture = async (file: File) => (await http.upload<UploadedImageDto>('/files/images', await shrinkImage(file))).url;

export const productsApi = {
  list: async (q: ListParams & { flags?: ProductFlag[]; sort?: 'newest' | 'stock' }) =>
    pageOf(await http.get<Page<ProductDto>>('/products', { page: q.page, limit: q.limit, search: q.search, flags: q.flags, sort: q.sort }), itemOf),
  /** Null when no item has this code. */
  byCode: async (code: string): Promise<Item | null> => {
    try {
      return itemOf(await http.get<ProductDto>(`/products/by-code/${encodeURIComponent(code)}`));
    } catch (err) {
      if ((err as { status?: number }).status === 404) return null;
      throw err;
    }
  },
  get: async (id: string) => itemOf(await http.get<ProductDto>(`/products/${id}`)),
  nextCode: async () => (await http.get<{ code: string }>('/products/next-code')).code,
  stats: () => http.get<ProductStatsDto>('/products/stats'),
  create: async (draft: ItemDraft) => itemOf(await http.post<ProductDto>('/products', { code: draft.code, ...bodyOf(draft) })),
  update: async (id: string, draft: ItemDraft) => itemOf(await http.patch<ProductDto>(`/products/${id}`, bodyOf(draft))),
  changeCode: (id: string, newCode: string) => http.post<BarcodeChangeDto>(`/products/${id}/change-code`, { newCode }),
  barcodeChanges: (q: ListParams) => http.get<Page<BarcodeChangeDto>>('/products/barcode-changes', { page: q.page, limit: q.limit, search: q.search }),
};

export interface TransferInput {
  remarks: string;
  from: { itemId: string; qty: number; price: number };
  to: { itemId: string; qty: number; price: number };
}

export const transfersApi = {
  nextInvoice: async () => (await http.get<NextInvoiceDto>('/transfers/next-invoice')).invoiceNo,
  create: (t: TransferInput) => {
    const body: CreateTransferDto = {
      remarks: t.remarks,
      fromProductId: t.from.itemId,
      toProductId: t.to.itemId,
      outQty: t.from.qty,
      outPrice: toPoisha(t.from.price),
      inQty: t.to.qty,
      inPrice: toPoisha(t.to.price),
    };
    return http.post<TransferDto>('/transfers', body);
  },
};

export const imeisApi = {
  list: (q: ListParams) => http.get<Page<ImeiDto>>('/imeis', { page: q.page, limit: q.limit, search: q.search }),
  change: (id: string, serial: string) => http.patch<ImeiDto>(`/imeis/${id}`, { serial }),
};

export const discountsApi = {
  nextRef: async () => (await http.get<NextInvoiceDto>('/discounts/next-ref')).invoiceNo,
  create: (d: { fromDate: string; toDate: string; itemId: string; percent: number }) => {
    const body: CreateDiscountDto = { fromDate: d.fromDate, toDate: d.toDate, type: 'item', productId: d.itemId, percent: d.percent };
    return http.post<DiscountDto>('/discounts', body);
  },
};

export const labelDesignApi = {
  get: () => http.get<LabelDesignDto>('/settings/label-design'),
  save: (design: LabelDesignDto) => http.put<LabelDesignDto>('/settings/label-design', design),
};
