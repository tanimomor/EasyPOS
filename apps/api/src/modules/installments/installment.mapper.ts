import type { InstallmentDto } from '@easypos/shared';
import type { InstallmentRow } from './installment.repository';

export const toInstallmentDto = (row: InstallmentRow): InstallmentDto => ({
  id: row.id,
  installmentId: row.installmentId,
  invoice: row.invoice,
  clientName: row.clientName,
  mobile: row.mobile,
  total: row.total,
  down: row.down,
  remaining: Math.max(0, row.total - row.down),
  type: row.type,
  date: row.date,
  amount: row.amount,
  count: row.count,
  paid: row.paid,
  reminder: row.reminder,
  complete: row.complete,
  endedBy: row.endedBy,
  endedDate: row.endedDate,
  createdAt: row.createdAt.toISOString(),
});
