import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { UserService } from '../users';
import { DrizzleAssetDisposalRepository } from './asset-disposal.repository';
import { DrizzleAssetMaintenanceRepository } from './asset-maintenance.repository';
import { AssetController } from './asset.controller';
import { DrizzleAssetRepository } from './asset.repository';
import { AssetService } from './asset.service';

export { assetRoutes } from './asset.routes';
export { AssetService } from './asset.service';

export const createAssetService = (deps: { db: Database; users: UserService; clock: Clock }) =>
  new AssetService({ ...deps, assets: new DrizzleAssetRepository(deps.db), maintenance: new DrizzleAssetMaintenanceRepository(deps.db), disposals: new DrizzleAssetDisposalRepository(deps.db) });
export const createAssetController = (service: AssetService) => new AssetController(service);
