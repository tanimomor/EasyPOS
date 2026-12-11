import type { CreateTaskDto, Page, TaskDto, UpdateTaskDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';

export type Task = TaskDto;

export const tasks = createApiCollection<Task>('tasks', {
  list: async (page, limit) => http.get<Page<TaskDto>>('/tasks', { page, limit }),
  create: async (row) => http.post<TaskDto>('/tasks', row as CreateTaskDto),
  update: async (id, patch) => http.patch<TaskDto>(`/tasks/${id}`, patch as UpdateTaskDto),
});
