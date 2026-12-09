import type { BarcodeChangeDto, ProductDto } from '@easypos/shared';
import type { BarcodeChangeRow, ProductRow } from './product.repository';

export const toProductDto = (row: ProductRow, stock: number): ProductDto => ({
  id: row.id,
  code: row.code,
  name: row.name,
  description: row.description,
  categoryId: row.categoryId,
  departmentId: row.departmentId,
  companyId: row.companyId,
  unitId: row.unitId,
  subcategoryId: row.subcategoryId,
  supplierId: row.supplierId,
  purchasePrice: row.purchasePrice,
  salesPrice: row.salesPrice,
  wholesalePrice: row.wholesalePrice,
  active: row.active,
  expireDate: row.expireDate,
  boxOrPack: row.boxOrPack,
  warranty: row.warranty,
  nonCountStock: row.nonCountStock,
  imei: row.imei,
  yard: row.yard,
  vehicle: row.vehicle,
  color: row.color,
  imageUrl: row.imageUrl,
  stock,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toBarcodeChangeDto = (row: BarcodeChangeRow): BarcodeChangeDto => ({
  id: row.id,
  productId: row.productId,
  itemName: row.itemName,
  firstCode: row.firstCode,
  previousCode: row.previousCode,
  newCode: row.newCode,
  entryBy: row.entryBy,
  branch: row.branch,
  createdAt: row.createdAt.toISOString(),
});
