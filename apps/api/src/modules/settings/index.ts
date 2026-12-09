import type { Database } from '../../db/client';
import type { PictureStorage } from '../../lib/storage';
import type { TenantService } from '../tenants';
import { SettingController } from './setting.controller';
import { DrizzleSettingRepository } from './setting.repository';
import { SettingService } from './setting.service';

export { settingRoutes } from './setting.routes';
export { SettingService } from './setting.service';

export const createSettingService = (db: Database, tenants: TenantService, storage: PictureStorage) => new SettingService(new DrizzleSettingRepository(db), tenants, storage);
export const createSettingController = (service: SettingService) => new SettingController(service);
