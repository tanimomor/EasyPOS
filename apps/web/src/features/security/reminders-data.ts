import type { CreateReminderDto, Page, ReminderDto, UpdateReminderDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';
import { toPoisha, toTaka } from '@/shared/lib/money';

const n = (v: unknown) => Number(v) || 0;

/** A reminder as the screen uses it: the amount in taka (the API keeps whole poisha). */
export type Reminder = Omit<ReminderDto, 'amount'> & { amount: number | '' };
const reminderOf = (d: ReminderDto): Reminder => ({ ...d, amount: toTaka(d.amount) });
const reminderBody = (r: Partial<Reminder>): Partial<CreateReminderDto> => ({ ...r, amount: r.amount === undefined ? undefined : toPoisha(n(r.amount)) });

export const reminders = createApiCollection<Reminder>('reminders', {
  list: async (page, limit) => {
    const p = await http.get<Page<ReminderDto>>('/reminders', { page, limit });
    return { ...p, items: p.items.map(reminderOf) };
  },
  create: async (row) => reminderOf(await http.post<ReminderDto>('/reminders', reminderBody(row) as CreateReminderDto)),
  update: async (id, patch) => reminderOf(await http.patch<ReminderDto>(`/reminders/${id}`, reminderBody(patch) as UpdateReminderDto)),
});
