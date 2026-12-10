import type { TargetDto } from '@easypos/shared';
import type { TargetRow } from './target.repository';

export const toTargetDto = (row: TargetRow): TargetDto => ({
  id: row.id,
  type: row.type,
  reference: row.reference,
  refCode: row.refCode,
  period: row.period,
  start: row.start,
  end: row.end,
  target: row.target,
  achieved: row.achieved,
  createdAt: row.createdAt.toISOString(),
});
