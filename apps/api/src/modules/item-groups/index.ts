import type { Database } from '../../db/client';
import { ItemGroupController } from './item-group.controller';
import { DrizzleItemGroupRepository } from './item-group.repository';
import { ItemGroupService, type UsageChecker } from './item-group.service';

export { itemGroupRoutes } from './item-group.routes';
export { ItemGroupService, type UsageChecker } from './item-group.service';

export const createItemGroupService = (db: Database, isUsed: UsageChecker) => new ItemGroupService(new DrizzleItemGroupRepository(db), isUsed);
export const createItemGroupController = (service: ItemGroupService) => new ItemGroupController(service);
