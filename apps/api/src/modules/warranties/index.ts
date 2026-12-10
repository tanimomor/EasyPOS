import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { ProductService } from '../products';
import { DrizzleWarrantyRepository } from './warranty.repository';
import { WarrantyController } from './warranty.controller';
import { WarrantyService } from './warranty.service';

export { warrantyRoutes } from './warranty.routes';
export { WarrantyService } from './warranty.service';

export const createWarrantyService = (deps: { db: Database; products: ProductService; clock: Clock }) => new WarrantyService({ ...deps, repository: new DrizzleWarrantyRepository(deps.db) });
export const createWarrantyController = (service: WarrantyService) => new WarrantyController(service);
