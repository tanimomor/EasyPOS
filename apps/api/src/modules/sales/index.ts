import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { ClientService } from '../clients';
import type { ProductService } from '../products';
import type { StockService } from '../stock';
import type { UserService } from '../users';
import { SaleController } from './sale.controller';
import { DrizzleSaleRepository } from './sale.repository';
import { SaleService } from './sale.service';

export { saleRoutes } from './sale.routes';

export interface SaleModuleDeps {
  db: Database;
  clients: ClientService;
  products: ProductService;
  stock: StockService;
  users: UserService;
  clock: Clock;
}

export const createSaleController = (deps: SaleModuleDeps) => new SaleController(new SaleService({ ...deps, repository: new DrizzleSaleRepository(deps.db) }));
