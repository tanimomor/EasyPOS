import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const VEHICLE_STATUSES = ['Active', 'Inactive'] as const;

const vehiclePlain = {
  number: z.string().trim().min(1, 'Vehicle Number is required').max(80),
  model: z.string().trim().max(120),
  dailyTarget: priceSchema,
  status: z.enum(VEHICLE_STATUSES),
  purchaseDate: dateSchema.or(z.literal('')),
  purchasePrice: priceSchema,
  note: z.string().trim().max(300),
  photo: z.string().trim().max(200),
  document: z.string().trim().max(200),
  driverId: idSchema.nullable(),
};
export const createVehicleSchema = z.object({ ...vehiclePlain, model: vehiclePlain.model.default(''), dailyTarget: vehiclePlain.dailyTarget.default(0), status: vehiclePlain.status.default('Active'), purchaseDate: vehiclePlain.purchaseDate.default(''), purchasePrice: vehiclePlain.purchasePrice.default(0), note: vehiclePlain.note.default(''), photo: vehiclePlain.photo.default(''), document: vehiclePlain.document.default(''), driverId: vehiclePlain.driverId.default(null) });
export type CreateVehicleDto = z.infer<typeof createVehicleSchema>;
export const updateVehicleSchema = z.object(vehiclePlain).partial();
export type UpdateVehicleDto = z.infer<typeof updateVehicleSchema>;
export interface VehicleDto extends CreateVehicleDto {
  id: string;
  createdAt: string;
}
export const vehicleListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type VehicleListQuery = z.infer<typeof vehicleListQuerySchema>;
export const vehicleIdParams = z.object({ id: idSchema });

export const DRIVER_STATUSES = ['Active', 'Inactive'] as const;

const driverPlain = {
  name: z.string().trim().min(1, 'Driver Name is required').max(160),
  mobile: z.string().trim().max(15),
  nid: z.string().trim().max(40),
  status: z.enum(DRIVER_STATUSES),
  licenseNo: z.string().trim().max(60),
  licenseExpiry: dateSchema.or(z.literal('')),
  joinDate: dateSchema.or(z.literal('')),
  deposit: priceSchema,
  address: z.string().trim().max(300),
  guarantor: z.string().trim().max(160),
  guarantorMobile: z.string().trim().max(15),
  note: z.string().trim().max(300),
};
export const createDriverSchema = z.object({ ...driverPlain, mobile: driverPlain.mobile.default(''), nid: driverPlain.nid.default(''), status: driverPlain.status.default('Active'), licenseNo: driverPlain.licenseNo.default(''), licenseExpiry: driverPlain.licenseExpiry.default(''), joinDate: driverPlain.joinDate.default(''), deposit: driverPlain.deposit.default(0), address: driverPlain.address.default(''), guarantor: driverPlain.guarantor.default(''), guarantorMobile: driverPlain.guarantorMobile.default(''), note: driverPlain.note.default('') });
export type CreateDriverDto = z.infer<typeof createDriverSchema>;
export const updateDriverSchema = z.object(driverPlain).partial();
export type UpdateDriverDto = z.infer<typeof updateDriverSchema>;
export interface DriverDto extends CreateDriverDto {
  id: string;
  createdAt: string;
}
export const driverListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type DriverListQuery = z.infer<typeof driverListQuerySchema>;
export const driverIdParams = z.object({ id: idSchema });

export const COLLECTION_STATUSES = ['Worked', 'Off', 'Breakdown'] as const;

const collectPlain = {
  date: dateSchema,
  vehicleId: idSchema,
  driverId: idSchema.nullable(),
  status: z.enum(COLLECTION_STATUSES),
  deposit: priceSchema,
  expense: priceSchema,
  deposited: z.boolean(),
  remark: z.string().trim().max(300),
  photo: z.string().trim().max(200),
};
export const createCollectSchema = z.object({ ...collectPlain, driverId: collectPlain.driverId.default(null), status: collectPlain.status.default('Worked'), deposit: collectPlain.deposit.default(0), expense: collectPlain.expense.default(0), deposited: collectPlain.deposited.default(false), remark: collectPlain.remark.default(''), photo: collectPlain.photo.default('') });
export type CreateCollectDto = z.infer<typeof createCollectSchema>;
export const updateCollectSchema = z.object(collectPlain).partial();
export type UpdateCollectDto = z.infer<typeof updateCollectSchema>;
export interface CollectDto extends CreateCollectDto {
  id: string;
  vehicle: string;
  driver: string;
  createdAt: string;
}
export const collectListQuerySchema = paginationQuerySchema.extend({ from: dateSchema.optional(), to: dateSchema.optional(), vehicleId: idSchema.optional() });
export type CollectListQuery = z.infer<typeof collectListQuerySchema>;
export const collectIdParams = z.object({ id: idSchema });

export const PAY_BY = ['Owner', 'Driver'] as const;
export const PAY_STATUSES = ['Paid', 'Due'] as const;

const servicePlain = {
  date: dateSchema,
  vehicleId: idSchema,
  type: z.string().trim().min(1, 'Expense Type is required').max(60),
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
  paidBy: z.enum(PAY_BY),
  payStatus: z.enum(PAY_STATUSES),
  downtimeId: idSchema.nullable(),
  mechanic: z.string().trim().max(160),
  billNo: z.string().trim().max(60),
  description: z.string().trim().max(300),
  photo: z.string().trim().max(200),
};
export const createServiceExpenseSchema = z.object({ ...servicePlain, paidBy: servicePlain.paidBy.default('Owner'), payStatus: servicePlain.payStatus.default('Paid'), downtimeId: servicePlain.downtimeId.default(null), mechanic: servicePlain.mechanic.default(''), billNo: servicePlain.billNo.default(''), description: servicePlain.description.default(''), photo: servicePlain.photo.default('') });
export type CreateServiceExpenseDto = z.infer<typeof createServiceExpenseSchema>;
export interface ServiceExpenseDto extends CreateServiceExpenseDto {
  id: string;
  /** "CNGSVC-202612.1" */
  voucher: string;
  vehicle: string;
  createdAt: string;
}
export const serviceExpenseListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional(), from: dateSchema.optional(), to: dateSchema.optional(), vehicleId: idSchema.optional() });
export type ServiceExpenseListQuery = z.infer<typeof serviceExpenseListQuerySchema>;

export const DOWNTIME_TYPES = ['Full Day', 'Half Day', 'Hours'] as const;

const downtimePlain = {
  vehicleId: idSchema,
  from: dateSchema,
  restarted: dateSchema.or(z.literal('')),
  type: z.enum(DOWNTIME_TYPES),
  reason: z.string().trim().min(1, 'Reason is required').max(80),
  loss: priceSchema,
  note: z.string().trim().max(300),
  photo: z.string().trim().max(200),
};
export const createDowntimeSchema = z.object({ ...downtimePlain, restarted: downtimePlain.restarted.default(''), type: downtimePlain.type.default('Full Day'), loss: downtimePlain.loss.default(0), note: downtimePlain.note.default(''), photo: downtimePlain.photo.default('') });
export type CreateDowntimeDto = z.infer<typeof createDowntimeSchema>;
export const updateDowntimeSchema = z.object(downtimePlain).partial();
export type UpdateDowntimeDto = z.infer<typeof updateDowntimeSchema>;
export interface DowntimeDto extends CreateDowntimeDto {
  id: string;
  vehicle: string;
  driver: string;
  createdAt: string;
}
export const downtimeListQuerySchema = paginationQuerySchema.extend({ from: dateSchema.optional(), to: dateSchema.optional() });
export type DowntimeListQuery = z.infer<typeof downtimeListQuerySchema>;
export const downtimeIdParams = z.object({ id: idSchema });
