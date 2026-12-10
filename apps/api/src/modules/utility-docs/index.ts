import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { ProductService } from '../products';
import type { UserService } from '../users';
import { UtilityDocController } from './utility-doc.controller';
import { DrizzleUtilityDocRepository } from './utility-doc.repository';
import { UtilityDocService } from './utility-doc.service';

export { utilityDocRoutes } from './utility-doc.routes';
export { UtilityDocService } from './utility-doc.service';

export const createUtilityDocService = (deps: { db: Database; products: ProductService; users: UserService; clock: Clock }) => new UtilityDocService({ ...deps, repository: new DrizzleUtilityDocRepository(deps.db) });
export const createUtilityDocControllers = (service: UtilityDocService) => ({
  transfers: new UtilityDocController(service, 'transfer'),
  quotations: new UtilityDocController(service, 'quotation'),
  chalans: new UtilityDocController(service, 'chalan'),
  damages: new UtilityDocController(service, 'damage'),
});
