import {
  assetDisposalListQuerySchema,
  assetIdParams,
  assetListQuerySchema,
  assetMaintenanceListQuerySchema,
  createAssetDisposalSchema,
  createAssetMaintenanceSchema,
  createAssetSchema,
  updateAssetSchema,
} from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { AssetController } from './asset.controller';

export function assetRoutes({ controller, authenticate }: { controller: AssetController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('bank.read');
  const write = authorize('bank.write');

  router.get('/', read, validateQuery(assetListQuerySchema), controller.list);
  router.post('/', write, validateBody(createAssetSchema), controller.create);
  router.patch('/:id', write, validateParams(assetIdParams), validateBody(updateAssetSchema), controller.update);

  router.get('/maintenance', read, validateQuery(assetMaintenanceListQuerySchema), controller.listMaintenance);
  router.post('/maintenance', write, validateBody(createAssetMaintenanceSchema), controller.createMaintenance);
  router.delete('/maintenance/:id', write, validateParams(assetIdParams), controller.removeMaintenance);

  router.get('/disposals', read, validateQuery(assetDisposalListQuerySchema), controller.listDisposals);
  router.post('/disposals', write, validateBody(createAssetDisposalSchema), controller.createDisposal);
  return router;
}
