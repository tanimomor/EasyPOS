import type { AssetDisposalListQuery, AssetListQuery, AssetMaintenanceListQuery, CreateAssetDisposalDto, CreateAssetDto, CreateAssetMaintenanceDto, UpdateAssetDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { AssetService } from './asset.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class AssetController {
  constructor(private readonly service: AssetService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as AssetListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateAssetDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateAssetDto));
  };

  listMaintenance: RequestHandler = async (req, res) => {
    res.json(await this.service.listMaintenance(req.tenantId!, res.locals.query as AssetMaintenanceListQuery));
  };
  createMaintenance: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.createMaintenance(req.tenantId!, req.auth!.userId, req.body as CreateAssetMaintenanceDto));
  };
  removeMaintenance: RequestHandler = async (req, res) => {
    await this.service.removeMaintenance(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };

  listDisposals: RequestHandler = async (req, res) => {
    res.json(await this.service.listDisposals(req.tenantId!, res.locals.query as AssetDisposalListQuery));
  };
  createDisposal: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.createDisposal(req.tenantId!, req.auth!.userId, req.body as CreateAssetDisposalDto));
  };
}
