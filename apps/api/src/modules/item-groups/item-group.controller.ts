import type { CreateItemGroupDto, ItemGroupKind, RenameItemGroupDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { ItemGroupService } from './item-group.service';

export class ItemGroupController {
  constructor(private readonly service: ItemGroupService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, (res.locals.query as { kind?: ItemGroupKind }).kind));
  };

  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.body as CreateItemGroupDto));
  };

  rename: RequestHandler = async (req, res) => {
    res.json(await this.service.rename(req.tenantId!, (res.locals.params as { id: string }).id, (req.body as RenameItemGroupDto).name));
  };

  remove: RequestHandler = async (req, res) => {
    await this.service.remove(req.tenantId!, (res.locals.params as { id: string }).id);
    res.status(204).end();
  };
}
