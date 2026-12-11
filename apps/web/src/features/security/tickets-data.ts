import type { CreateTicketDto, Page, TicketDto, UpdateTicketDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';

export type Ticket = TicketDto;

export const tickets = createApiCollection<Ticket>('tickets', {
  list: async (page, limit) => http.get<Page<TicketDto>>('/tickets', { page, limit }),
  create: async (row) => http.post<TicketDto>('/tickets', row as CreateTicketDto),
  update: async (id, patch) => http.patch<TicketDto>(`/tickets/${id}`, patch as UpdateTicketDto),
});
