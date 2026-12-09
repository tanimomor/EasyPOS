import type { AssetDisposalDto, AssetDto, AssetMaintenanceDto } from '@easypos/shared';
import type { AssetDisposalRow } from './asset-disposal.repository';
import type { AssetMaintenanceRow } from './asset-maintenance.repository';
import type { AssetRow } from './asset.repository';

const DAY = 86400000;
/** The cost less its depreciation up to a date: the yearly percent of the cost, counted by day, never below the salvage value. */
export function bookValueOf(a: Pick<AssetRow, 'cost' | 'depreciation' | 'salvage' | 'purchaseDate'>, asOf: string): number {
  const days = Math.max(0, Math.round((Date.parse(asOf) - Date.parse(a.purchaseDate)) / DAY));
  const lost = (a.cost * a.depreciation * days) / 100 / 365;
  return Math.round(Math.max(a.salvage, a.cost - lost));
}

export const toAssetDto = (row: AssetRow, asOf: string): AssetDto => ({
  id: row.id,
  code: row.code,
  invoice: row.invoice,
  name: row.name,
  category: row.category,
  qty: row.qty,
  brand: row.brand,
  serial: row.serial,
  purchaseDate: row.purchaseDate,
  responsible: row.responsible,
  location: row.location,
  payMode: row.payMode,
  cost: row.cost,
  depreciation: row.depreciation,
  salvage: row.salvage,
  remarks: row.remarks,
  photo: row.photo,
  document: row.document,
  status: row.status,
  bookValue: row.status === 'Active' ? bookValueOf(row, asOf) : 0,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toAssetMaintenanceDto = (row: AssetMaintenanceRow, assetCode: string, assetName: string): AssetMaintenanceDto => ({
  id: row.id,
  invoice: row.invoice,
  date: row.date,
  assetId: row.assetId,
  assetCode,
  assetName,
  vendor: row.vendor,
  work: row.work,
  payMode: row.payMode,
  amount: row.amount,
  remarks: row.remarks,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toAssetDisposalDto = (row: AssetDisposalRow, assetCode: string, assetName: string): AssetDisposalDto => ({
  id: row.id,
  invoice: row.invoice,
  date: row.date,
  assetId: row.assetId,
  assetCode,
  assetName,
  type: row.type,
  buyer: row.buyer,
  receiveMode: row.receiveMode,
  bookValue: row.bookValue,
  amount: row.amount,
  gain: row.gain,
  remarks: row.remarks,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
