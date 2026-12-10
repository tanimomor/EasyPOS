import type { CreateCylinderTestDto, CylinderSetupDto, CylinderTestListQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { CylinderService } from './cylinder.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class CylinderSetupController {
  constructor(private readonly service: CylinderService) {}
  get: RequestHandler = async (req, res) => res.json(await this.service.getSetup(req.tenantId!));
  save: RequestHandler = async (req, res) => res.json(await this.service.saveSetup(req.tenantId!, req.body as CylinderSetupDto));
}

export class CylinderTestController {
  constructor(private readonly service: CylinderService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listTests(req.tenantId!, res.locals.query as CylinderTestListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createTest(req.tenantId!, req.auth!.userId, req.body as CreateCylinderTestDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeTest(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}
