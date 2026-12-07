import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { ClientService } from '../clients';
import type { ProductService } from '../products';
import type { StockService } from '../stock';
import type { UserService } from '../users';
import { PurchaseController } from './purchase.controller';
import { DrizzlePurchaseRepository } from './purchase.repository';
import { PurchaseService } from './purchase.service';

export { purchaseRoutes } from './purchase.routes';

export interface PurchaseModuleDeps {
  db: Database;
  clients: ClientService;
  products: ProductService;
  stock: StockService;
  users: UserService;
  clock: Clock;
}

export const createPurchaseController = (deps: PurchaseModuleDeps) => new PurchaseController(new PurchaseService({ ...deps, repository: new DrizzlePurchaseRepository(deps.db) }));
