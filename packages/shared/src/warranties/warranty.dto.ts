import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';

export const WARRANTY_STATUSES = ['Pending', 'Sent', 'Returned', 'Delivered'] as const;
export type WarrantyStatus = (typeof WARRANTY_STATUSES)[number];

/** "2026-12-08 14:30" */
const stamp = z.string().trim().max(20);
const optionalStamp = stamp.or(z.literal(''));

export const warrantyItemSchema = z.object({
  productId: idSchema,
  serial: z.string().trim().min(1, 'Serial No is required').max(80),
  problem: z.string().trim().max(300).default(''),
});
export type WarrantyItemDto = z.infer<typeof warrantyItemSchema>;

export const createWarrantyBatchSchema = z.object({
  clientCode: z.string().trim().max(40).default(''),
  customer: z.string().trim().min(1, 'Customer Name is required').max(160).default('Cash'),
  mobile: z.string().trim().min(1, 'Mobile is required').max(15),
  address: z.string().trim().max(300).default(''),
  total: priceSchema.default(0),
  paid: priceSchema.default(0),
  sms: z.boolean().default(false),
  items: z.array(warrantyItemSchema).min(1, 'Add at least one product'),
});
export type CreateWarrantyBatchDto = z.infer<typeof createWarrantyBatchSchema>;

const updatePlain = {
  newSerial: z.string().trim().max(80),
  problem: z.string().trim().max(300),
  status: z.enum(WARRANTY_STATUSES),
  supplier: z.string().trim().max(160),
  supplierMobile: z.string().trim().max(15),
  supplierAddress: z.string().trim().max(300),
  transport: z.string().trim().max(160),
  sentDate: optionalStamp,
  returnDate: optionalStamp,
  returnStatus: z.string().trim().max(40),
  supplierCost: priceSchema,
  deliveredDate: optionalStamp,
  total: priceSchema,
  paid: priceSchema,
};
export const updateWarrantySchema = z.object(updatePlain).partial();
export type UpdateWarrantyDto = z.infer<typeof updateWarrantySchema>;

export interface WarrantyDto {
  id: string;
  /** "W-202612.1", shared by every item received in the same batch. */
  wid: string;
  date: string;
  clientCode: string;
  customer: string;
  mobile: string;
  address: string;
  itemCode: string;
  item: string;
  serial: string;
  newSerial: string;
  problem: string;
  status: WarrantyStatus;
  supplier: string;
  supplierMobile: string;
  supplierAddress: string;
  transport: string;
  sentDate: string;
  returnDate: string;
  returnStatus: string;
  supplierCost: number;
  deliveredDate: string;
  total: number;
  paid: number;
  createdAt: string;
}
export const warrantyListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(WARRANTY_STATUSES).optional(),
  from: z.string().trim().max(10).optional(),
  to: z.string().trim().max(10).optional(),
});
export type WarrantyListQuery = z.infer<typeof warrantyListQuerySchema>;
export const warrantyIdParams = z.object({ id: idSchema });
