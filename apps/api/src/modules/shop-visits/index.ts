import type { Database } from '../../db/client';
import type { UserService } from '../users';
import { ShopVisitController } from './shop-visit.controller';
import { DrizzleShopVisitRepository } from './shop-visit.repository';
import { ShopVisitService } from './shop-visit.service';

export { shopVisitRoutes } from './shop-visit.routes';
export { ShopVisitService } from './shop-visit.service';

export const createShopVisitService = (deps: { db: Database; users: UserService }) => new ShopVisitService({ repository: new DrizzleShopVisitRepository(deps.db), users: deps.users });
export const createShopVisitController = (service: ShopVisitService) => new ShopVisitController(service);
