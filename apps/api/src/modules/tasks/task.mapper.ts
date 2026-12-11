import type { TaskDto } from '@easypos/shared';
import type { TaskRow } from './task.repository';

export const toTaskDto = (row: TaskRow, today: string, assignedToName: string): TaskDto => ({
  id: row.id,
  taskNo: row.taskNo,
  date: row.date,
  remindDate: row.remindDate,
  title: row.title,
  description: row.description,
  priority: row.priority,
  status: row.status,
  completed: row.completed,
  assignedToId: row.assignedToId,
  assignedToName,
  reminded: row.remindDate !== '' && row.remindDate <= today && !row.completed,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
