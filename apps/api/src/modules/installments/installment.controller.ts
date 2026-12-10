import type { CreateInstallmentDto, InstallmentListQuery, UpdateInstallmentDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { InstallmentService } from './installment.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class InstallmentController {
  constructor(private readonly service: InstallmentService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.list(req.tenantId!, res.locals.query as InstallmentListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.create(req.tenantId!, req.body as CreateInstallmentDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateInstallmentDto));
}
