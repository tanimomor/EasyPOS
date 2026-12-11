import type { TicketDto } from '@easypos/shared';
import type { TicketRow } from './ticket.repository';

export const toTicketDto = (row: TicketRow): TicketDto => ({
  id: row.id,
  ticketId: row.ticketId,
  category: row.category,
  subject: row.subject,
  description: row.description,
  attachments: row.attachments as string[],
  status: row.status,
  replied: row.replied,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
