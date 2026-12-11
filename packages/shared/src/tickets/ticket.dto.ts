import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';

export const TICKET_CATEGORIES = ['Technical Issue', 'Billing', 'Feature Request', 'Other'] as const;
export const TICKET_STATUSES = ['Open', 'Closed'] as const;

/** No defaults here: a change that leaves a field out must keep it, so only `createTicketSchema` adds them. */
const plain = {
  category: z.enum(TICKET_CATEGORIES),
  subject: z.string().trim().min(1, 'Subject is required').max(160),
  description: z.string().trim().min(1, 'Description is required').max(2000),
  /** Pictures already uploaded through `POST /files/images`; up to 5 per ticket. */
  attachments: z.array(z.string().url()).max(5),
  status: z.enum(TICKET_STATUSES),
  /** Set by staff once someone has answered the ticket elsewhere; there is no reply thread here. */
  replied: z.boolean(),
};

export const createTicketSchema = z.object({
  ...plain,
  category: plain.category.default('Other'),
  attachments: plain.attachments.default([]),
  status: plain.status.default('Open'),
  replied: plain.replied.default(false),
});
export type CreateTicketDto = z.infer<typeof createTicketSchema>;

export const updateTicketSchema = z.object(plain).partial();
export type UpdateTicketDto = z.infer<typeof updateTicketSchema>;

export interface TicketDto extends CreateTicketDto {
  id: string;
  ticketId: string;
  entry: string;
  createdAt: string;
}

export const ticketListQuerySchema = paginationQuerySchema.extend({
  /** Looks in the ticket id, subject and description. */
  search: z.string().trim().max(100).optional(),
});
export type TicketListQuery = z.infer<typeof ticketListQuerySchema>;

export const ticketIdParams = z.object({ id: idSchema });
