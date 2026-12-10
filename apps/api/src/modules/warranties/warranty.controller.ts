import type { CreateWarrantyBatchDto, UpdateWarrantyDto, WarrantyListQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { WarrantyService } from './warranty.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class WarrantyController {
  constructor(private readonly service: WarrantyService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.list(req.tenantId!, res.locals.query as WarrantyListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createBatch(req.tenantId!, req.body as CreateWarrantyBatchDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateWarrantyDto));
}
