import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { dateSchema } from '../clients/client.dto';

export const REMINDER_TYPES = ['Once', 'Daily', 'Weekly', 'Monthly'] as const;

/** No defaults here: a change that leaves a field out must keep it, so only `createReminderSchema` adds them. */
const plain = {
  date: dateSchema,
  reminderType: z.enum(REMINDER_TYPES),
  type: z.string().trim().max(60),
  name: z.string().trim().max(160),
  mobile: z.string().trim().max(15).regex(/^(\+?[0-9]{6,15})?$/, 'Mobile must be 6 to 15 digits'),
  address: z.string().trim().max(300),
  amount: z.number().int().min(0),
  remarks: z.string().trim().min(1, 'Remarks is required').max(500),
  finished: z.boolean(),
};

export const createReminderSchema = z.object({
  ...plain,
  reminderType: plain.reminderType.default('Once'),
  type: plain.type.default(''),
  name: plain.name.default(''),
  mobile: plain.mobile.default(''),
  address: plain.address.default(''),
  amount: plain.amount.default(0),
  finished: plain.finished.default(false),
});
export type CreateReminderDto = z.infer<typeof createReminderSchema>;

export const updateReminderSchema = z.object(plain).partial();
export type UpdateReminderDto = z.infer<typeof updateReminderSchema>;

export interface ReminderDto extends CreateReminderDto {
  id: string;
  invoiceNo: string;
  /** The weekday of `date`, worked out on the server ("Thursday"), not typed or stored. */
  day: string;
  entry: string;
  createdAt: string;
}

export const reminderListQuerySchema = paginationQuerySchema.extend({
  /** Looks in the invoice number, name and remarks. */
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type ReminderListQuery = z.infer<typeof reminderListQuerySchema>;

export const reminderIdParams = z.object({ id: idSchema });
