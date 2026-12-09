import type { CreateStockAuditDto, StockAuditListQuery, UpdateStockAuditDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { StockAuditService } from './stock-audit.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class StockAuditController {
  constructor(private readonly service: StockAuditService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as StockAuditListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateStockAuditDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateStockAuditDto));
  };
  remove: RequestHandler = async (req, res) => {
    await this.service.remove(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}
