import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { dateSchema } from '../clients/client.dto';

export const SHOP_VISIT_CLIENT_TYPES = ['Client', 'New'] as const;

const optionalDate = dateSchema.or(z.literal(''));

/** No defaults here: a change that leaves a field out must keep it, so only `createShopVisitSchema` adds them. */
const plain = {
  visitDate: dateSchema,
  clientType: z.enum(SHOP_VISIT_CLIENT_TYPES),
  /** The client's own code, when the visit is to a saved client; blank for a new shop (a prospect). */
  clientCode: z.string().trim().max(40),
  name: z.string().trim().min(1, 'Client / Shop Name is required').max(160),
  mobile: z.string().trim().max(15).regex(/^(\+?[0-9]{6,15})?$/, 'Mobile must be 6 to 15 digits'),
  address: z.string().trim().max(300),
  visitedBy: z.string().trim().max(160),
  followUp: optionalDate,
  purpose: z.string().trim().max(500),
  remarks: z.string().trim().max(500),
};

export const createShopVisitSchema = z.object({
  ...plain,
  clientType: plain.clientType.default('Client'),
  clientCode: plain.clientCode.default(''),
  mobile: plain.mobile.default(''),
  address: plain.address.default(''),
  visitedBy: plain.visitedBy.default(''),
  followUp: plain.followUp.default(''),
  purpose: plain.purpose.default(''),
  remarks: plain.remarks.default(''),
});
export type CreateShopVisitDto = z.infer<typeof createShopVisitSchema>;

export const updateShopVisitSchema = z.object(plain).partial();
export type UpdateShopVisitDto = z.infer<typeof updateShopVisitSchema>;

export interface ShopVisitDto extends CreateShopVisitDto {
  id: string;
  entry: string;
  createdAt: string;
}

export const shopVisitListQuerySchema = paginationQuerySchema.extend({
  /** Looks in the name, mobile, visited-by and purpose. */
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type ShopVisitListQuery = z.infer<typeof shopVisitListQuerySchema>;

export const shopVisitIdParams = z.object({ id: idSchema });
