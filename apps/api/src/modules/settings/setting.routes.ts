import { branchInfoSchema, createListOptionSchema, labelDesignSchema, projectSettingsSchema } from '@easypos/shared';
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
  // These names are picked on the client and sales screens, so whoever may add a client may add one.
  router.get('/list-options', authorize('customer.read'), controller.listOptions);
  router.post('/list-options', authorize('customer.write'), validateBody(createListOptionSchema), controller.addOption);
  router.get('/branch-info', authorize('settings.read'), controller.getBranchInfo);
  router.put('/branch-info', authorize('settings.write'), validateBody(branchInfoSchema), controller.saveBranchInfo);
  router.get('/project-settings', authorize('settings.read'), controller.getProjectSettings);
  router.put('/project-settings', authorize('settings.write'), validateBody(projectSettingsSchema), controller.saveProjectSettings);
  return router;
}
