import type { SoftwareUpdateDto } from '@easypos/shared';
import type { SoftwareUpdateRow } from './software-update.repository';

export const toSoftwareUpdateDto = (row: SoftwareUpdateRow, read: boolean): SoftwareUpdateDto => ({
  id: row.id,
  number: row.number,
  priority: row.priority,
  title: row.title,
  body: row.body,
  read,
  publishedAt: row.publishedAt.toISOString(),
});
