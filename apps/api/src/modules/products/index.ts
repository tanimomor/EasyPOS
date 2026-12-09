import type { Database } from '../../db/client';
import type { PictureStorage } from '../../lib/storage';
import type { ItemGroupService } from '../item-groups';
import type { StockService } from '../stock';
import type { TenantService } from '../tenants';
import type { UserService } from '../users';
import { ProductController } from './product.controller';
import { DrizzleProductRepository } from './product.repository';
import { ProductService } from './product.service';

export { productRoutes } from './product.routes';
export { ProductService } from './product.service';

export interface ProductModuleDeps {
  db: Database;
  groups: ItemGroupService;
  stock: StockService;
  users: UserService;
  tenants: TenantService;
  storage: PictureStorage;
}

export const createProductService = (deps: ProductModuleDeps) => new ProductService({ ...deps, repository: new DrizzleProductRepository(deps.db) });
export const createProductController = (service: ProductService) => new ProductController(service);
