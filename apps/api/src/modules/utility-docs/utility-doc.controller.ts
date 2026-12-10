import type { CreateUtilityDocDto, UtilityDocKind, UtilityDocListQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { UtilityDocService } from './utility-doc.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

/** One controller for each kind: the route says which. */
export class UtilityDocController {
  constructor(
    private readonly service: UtilityDocService,
    private readonly kind: UtilityDocKind,
  ) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, this.kind, res.locals.query as UtilityDocListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, this.kind, req.body as CreateUtilityDocDto));
  };
  remove: RequestHandler = async (req, res) => {
    await this.service.remove(req.tenantId!, this.kind, idOf(res.locals));
    res.status(204).end();
  };
}
