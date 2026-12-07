import type { Database } from '../../db/client';
import type { ProductService } from '../products';
import { ImeiController } from './imei.controller';
import { DrizzleImeiRepository } from './imei.repository';
import { ImeiService } from './imei.service';

export { imeiRoutes } from './imei.routes';
export { ImeiService } from './imei.service';

export const createImeiService = (db: Database, products: ProductService) => new ImeiService(new DrizzleImeiRepository(db), products);
export const createImeiController = (service: ImeiService) => new ImeiController(service);
