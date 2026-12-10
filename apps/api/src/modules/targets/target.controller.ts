import type { CreateTargetDto, TargetListQuery, UpdateTargetDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { TargetService } from './target.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class TargetController {
  constructor(private readonly service: TargetService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.list(req.tenantId!, res.locals.query as TargetListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.create(req.tenantId!, req.body as CreateTargetDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateTargetDto));
}
