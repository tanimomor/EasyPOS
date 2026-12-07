import type { ChangeImeiDto, SearchPageQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { ImeiService } from './imei.service';

export class ImeiController {
  constructor(private readonly service: ImeiService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as SearchPageQuery));
  };
  change: RequestHandler = async (req, res) => {
    res.json(await this.service.changeSerial(req.tenantId!, (res.locals.params as { id: string }).id, (req.body as ChangeImeiDto).serial));
  };
}
