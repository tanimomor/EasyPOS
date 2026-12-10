import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const PENDING_CHECK_TYPES = ['Receive', 'Send'] as const;
export type PendingCheckType = (typeof PENDING_CHECK_TYPES)[number];

const pendingPlain = {
  date: dateSchema,
  name: z.string().trim().min(1, 'Name is required').max(160),
  mobile: z.string().trim().max(15).regex(/^(\+?[0-9]{6,15})?$/, 'Mobile must be 6 to 15 digits'),
  checkNo: z.string().trim().min(1, 'Check No is required').max(60),
  issueDate: dateSchema,
  type: z.enum(PENDING_CHECK_TYPES),
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
};
export const createPendingCheckSchema = z.object({ ...pendingPlain, mobile: pendingPlain.mobile.default(''), type: pendingPlain.type.default('Receive') });
export type CreatePendingCheckDto = z.infer<typeof createPendingCheckSchema>;
export const updatePendingCheckSchema = z.object(pendingPlain).partial();
export type UpdatePendingCheckDto = z.infer<typeof updatePendingCheckSchema>;

export interface PendingCheckDto extends CreatePendingCheckDto {
  id: string;
  /** "PCE-3": the running number of this shop's pending checks. */
  voucher: string;
  entry: string;
  createdAt: string;
}

export const pendingCheckListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
});
export type PendingCheckListQuery = z.infer<typeof pendingCheckListQuerySchema>;
export const pendingCheckIdParams = z.object({ id: idSchema });

export const CHECK_ENTRY_DIRECTIONS = ['receive', 'payment'] as const;
export type CheckEntryDirection = (typeof CHECK_ENTRY_DIRECTIONS)[number];
export const CHECK_ENTRY_MODES = ['Cash', 'Bank'] as const;

const entryPlain = {
  date: dateSchema,
  clientCode: z.string().trim().max(40),
  name: z.string().trim().min(1, 'Search Client is required').max(160),
  address: z.string().trim().max(300),
  mobile: z.string().trim().max(15),
  checkNo: z.string().trim().max(60),
  mode: z.enum(CHECK_ENTRY_MODES),
  bankId: idSchema.nullable(),
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
  note: z.string().trim().max(300),
};
export const createCheckEntrySchema = z
  .object({ ...entryPlain, clientCode: entryPlain.clientCode.default(''), address: entryPlain.address.default(''), mobile: entryPlain.mobile.default(''), checkNo: entryPlain.checkNo.default(''), mode: entryPlain.mode.default('Cash'), bankId: entryPlain.bankId.default(null), note: entryPlain.note.default('') })
  .refine((e) => e.mode !== 'Bank' || e.bankId, { path: ['bankId'], message: 'A bank account is required' });
export type CreateCheckEntryDto = z.infer<typeof createCheckEntrySchema>;
export const updateCheckEntrySchema = z.object(entryPlain).partial();
export type UpdateCheckEntryDto = z.infer<typeof updateCheckEntrySchema>;

export interface CheckEntryDto {
  id: string;
  /** "PCP-..." for a payment, "PCR-..." for a receive. */
  voucher: string;
  direction: CheckEntryDirection;
  date: string;
  clientCode: string;
  name: string;
  address: string;
  mobile: string;
  checkNo: string;
  /** The matching pending check's amount, at the time this was saved. */
  balance: number;
  mode: string;
  bankId: string | null;
  bankName: string;
  amount: number;
  note: string;
  entry: string;
  createdAt: string;
}

export const checkEntryListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type CheckEntryListQuery = z.infer<typeof checkEntryListQuerySchema>;
export const checkEntryIdParams = z.object({ id: idSchema });
