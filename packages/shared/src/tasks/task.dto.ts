import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { dateSchema } from '../clients/client.dto';

export const TASK_PRIORITIES = ['Low', 'Normal', 'High'] as const;
export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'] as const;

const optionalDate = dateSchema.or(z.literal(''));

/** No defaults here: a change that leaves a field out must keep it, so only `createTaskSchema` adds them. */
const plain = {
  date: dateSchema,
  remindDate: optionalDate,
  title: z.string().trim().min(1, 'Task Name is required').max(160),
  description: z.string().trim().max(2000),
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(TASK_STATUSES),
  completed: z.boolean(),
  assignedToId: idSchema.nullable(),
};

export const createTaskSchema = z.object({
  ...plain,
  remindDate: plain.remindDate.default(''),
  description: plain.description.default(''),
  priority: plain.priority.default('Normal'),
  status: plain.status.default('Pending'),
  completed: plain.completed.default(false),
  assignedToId: plain.assignedToId.default(null),
});
export type CreateTaskDto = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object(plain).partial();
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;

export interface TaskDto extends Omit<CreateTaskDto, 'assignedToId'> {
  id: string;
  taskNo: string;
  assignedToId: string | null;
  assignedToName: string;
  /** The remind date has come, and the task is not finished yet. */
  reminded: boolean;
  entry: string;
  createdAt: string;
}

export const taskListQuerySchema = paginationQuerySchema.extend({
  /** Looks in the task number, name and assignee. */
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;

export const taskIdParams = z.object({ id: idSchema });
