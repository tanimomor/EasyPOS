import { labelDesignSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody } from '../../middleware/validate';
import type { SettingController } from './setting.controller';

export function settingRoutes({ controller, authenticate }: { controller: SettingController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/label-design', authorize('product.read'), controller.getLabelDesign);
  // The label design belongs to the items, so whoever may change items may change it.
  router.put('/label-design', authorize('product.write'), validateBody(labelDesignSchema), controller.saveLabelDesign);
  return router;
}
