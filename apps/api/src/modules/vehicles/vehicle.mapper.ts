import type { CollectDto, DowntimeDto, DriverDto, ServiceExpenseDto, VehicleDto } from '@easypos/shared';
import type { CollectRow } from './collect.repository';
import type { DowntimeRow } from './downtime.repository';
import type { DriverRow } from './driver.repository';
import type { ServiceExpenseRow } from './service-expense.repository';
import type { VehicleRow } from './vehicle.repository';

export const toVehicleDto = (row: VehicleRow): VehicleDto => ({
  id: row.id,
  number: row.number,
  model: row.model,
  dailyTarget: row.dailyTarget,
  status: row.status,
  purchaseDate: row.purchaseDate,
  purchasePrice: row.purchasePrice,
  note: row.note,
  photo: row.photo,
  document: row.document,
  driverId: row.driverId,
  createdAt: row.createdAt.toISOString(),
});

export const toDriverDto = (row: DriverRow): DriverDto => ({
  id: row.id,
  name: row.name,
  mobile: row.mobile,
  nid: row.nid,
  status: row.status,
  licenseNo: row.licenseNo,
  licenseExpiry: row.licenseExpiry,
  joinDate: row.joinDate,
  deposit: row.deposit,
  address: row.address,
  guarantor: row.guarantor,
  guarantorMobile: row.guarantorMobile,
  note: row.note,
  createdAt: row.createdAt.toISOString(),
});

export const toCollectDto = (row: CollectRow, vehicle: string, driver: string): CollectDto => ({
  id: row.id,
  date: row.date,
  vehicleId: row.vehicleId,
  driverId: row.driverId,
  status: row.status,
  deposit: row.deposit,
  expense: row.expense,
  deposited: row.deposited,
  remark: row.remark,
  photo: row.photo,
  vehicle,
  driver,
  createdAt: row.createdAt.toISOString(),
});

export const toServiceExpenseDto = (row: ServiceExpenseRow, vehicle: string): ServiceExpenseDto => ({
  id: row.id,
  voucher: row.voucher,
  date: row.date,
  vehicleId: row.vehicleId,
  type: row.type,
  amount: row.amount,
  paidBy: row.paidBy,
  payStatus: row.payStatus,
  downtimeId: row.downtimeId,
  mechanic: row.mechanic,
  billNo: row.billNo,
  description: row.description,
  photo: row.photo,
  vehicle,
  createdAt: row.createdAt.toISOString(),
});

export const toDowntimeDto = (row: DowntimeRow, vehicle: string, driver: string): DowntimeDto => ({
  id: row.id,
  vehicleId: row.vehicleId,
  from: row.from,
  restarted: row.restarted,
  type: row.type,
  reason: row.reason,
  loss: row.loss,
  note: row.note,
  photo: row.photo,
  vehicle,
  driver,
  createdAt: row.createdAt.toISOString(),
});
