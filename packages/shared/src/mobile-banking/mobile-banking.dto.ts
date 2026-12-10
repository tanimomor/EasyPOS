import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';

export const MB_SERVICE_TYPES = ['Mobile Banking', 'Recharge'] as const;

const servicePlain = {
  name: z.string().trim().min(1, 'Service Name is required').max(80),
  type: z.enum(MB_SERVICE_TYPES),
  number: z.string().trim().max(40),
  opening: priceSchema,
  openingDate: z.string().trim().max(10),
  order: z.number().int(),
  active: z.boolean(),
};
export const createMbServiceSchema = z.object({ ...servicePlain, type: servicePlain.type.default('Mobile Banking'), number: servicePlain.number.default(''), opening: servicePlain.opening.default(0), openingDate: servicePlain.openingDate.default(''), order: servicePlain.order.default(0), active: servicePlain.active.default(true) });
export type CreateMbServiceDto = z.infer<typeof createMbServiceSchema>;
export const updateMbServiceSchema = z.object(servicePlain).partial();
export type UpdateMbServiceDto = z.infer<typeof updateMbServiceSchema>;
export interface MbServiceDto extends CreateMbServiceDto {
  id: string;
  createdAt: string;
}
export const mbServiceListQuerySchema = paginationQuerySchema.extend({});
export type MbServiceListQuery = z.infer<typeof mbServiceListQuerySchema>;
export const mbServiceIdParams = z.object({ id: idSchema });

export const MB_TYPES = ['Cash In', 'Cash Out', 'Send Money', 'B2B Buy', 'B2B Sell', 'Load/Card Sell', 'Load/Card Buy', 'Due Collect', 'Due Pay', 'Balance Adjust'] as const;

export const createMbEntrySchema = z
  .object({
    at: z.string().trim().min(1).max(20),
    type: z.enum(MB_TYPES),
    serviceId: idSchema.nullable().default(null),
    /** Only used when `serviceId` is null (a Balance Adjust of the hand cash itself). */
    service: z.string().trim().max(80).default(''),
    party: z.string().trim().max(160).default(''),
    partyMobile: z.string().trim().max(15).default(''),
    /** A whole number of poisha; signed for a Balance Adjust (the real balance less the software balance), otherwise more than zero. */
    amount: z.number().int(),
    profit: priceSchema.default(0),
    due: z.boolean().default(false),
    refNo: z.string().trim().max(60).default(''),
    note: z.string().trim().max(300).default(''),
    /** Only trusted for a Balance Adjust; every other type has it worked out on the server. Signed: a service or hand cash may be adjusted down. */
    cash: z.number().int().default(0),
    serviceDelta: z.number().int().default(0),
  })
  .refine((d) => d.type === 'Balance Adjust' || d.amount > 0, { path: ['amount'], message: 'Amount is required' });
export type CreateMbEntryDto = z.infer<typeof createMbEntrySchema>;

export interface MbEntryDto {
  id: string;
  /** "MB-20261208.1" */
  invoice: string;
  at: string;
  type: (typeof MB_TYPES)[number];
  serviceId: string | null;
  service: string;
  party: string;
  amount: number;
  profit: number;
  cash: number;
  serviceDelta: number;
  due: number;
  refNo: string;
  note: string;
  entry: string;
  createdAt: string;
}
export const mbEntryListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional(), from: z.string().trim().max(20).optional(), to: z.string().trim().max(20).optional() });
export type MbEntryListQuery = z.infer<typeof mbEntryListQuerySchema>;
export const mbEntryIdParams = z.object({ id: idSchema });

export const MB_PERSON_KINDS = ['Receivable', 'Payable'] as const;

export const createMbPersonSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(160),
  mobile: z.string().trim().max(15).default(''),
  kind: z.enum(MB_PERSON_KINDS),
  amount: priceSchema.default(0),
  active: z.boolean().default(true),
});
export type CreateMbPersonDto = z.infer<typeof createMbPersonSchema>;
export interface MbPersonDto extends CreateMbPersonDto {
  id: string;
  lastEntry: string;
  createdAt: string;
}
export const mbPersonListQuerySchema = paginationQuerySchema.extend({});
export type MbPersonListQuery = z.infer<typeof mbPersonListQuerySchema>;
export const mbPersonIdParams = z.object({ id: idSchema });

export const mbSettingsSchema = z.object({
  handCashOpening: priceSchema.default(0),
  handCashDate: z.string().trim().max(10).default(''),
});
export type MbSettingsDto = z.infer<typeof mbSettingsSchema>;
