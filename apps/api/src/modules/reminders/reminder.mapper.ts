import type { ReminderDto } from '@easypos/shared';
import type { ReminderRow } from './reminder.repository';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The weekday of a "YYYY-MM-DD" date, worked out from the calendar date itself, never from a time zone. */
export const weekdayOf = (date: string): string => {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()]!;
};

export const toReminderDto = (row: ReminderRow): ReminderDto => ({
  id: row.id,
  invoiceNo: row.invoiceNo,
  date: row.date,
  day: weekdayOf(row.date),
  reminderType: row.reminderType,
  type: row.type,
  name: row.name,
  mobile: row.mobile,
  address: row.address,
  amount: row.amount,
  remarks: row.remarks,
  finished: row.finished,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
