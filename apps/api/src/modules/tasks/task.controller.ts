import type { CreateTaskDto, TaskListQuery, UpdateTaskDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { TaskService } from './task.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class TaskController {
  constructor(private readonly service: TaskService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as TaskListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateTaskDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateTaskDto));
  };
}
