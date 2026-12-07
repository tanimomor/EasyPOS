import type { Database } from '../../db/client';
import type { TenantService } from '../tenants';
import { SettingController } from './setting.controller';
import { DrizzleSettingRepository } from './setting.repository';
import { SettingService } from './setting.service';

export { settingRoutes } from './setting.routes';

export const createSettingController = (db: Database, tenants: TenantService) => new SettingController(new SettingService(new DrizzleSettingRepository(db), tenants));
