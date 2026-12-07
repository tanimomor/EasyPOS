import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { ProductService } from '../products';
import type { StockService } from '../stock';
import type { UserService } from '../users';
import { TransferController } from './transfer.controller';
import { DrizzleTransferRepository } from './transfer.repository';
import { TransferService } from './transfer.service';

export { transferRoutes } from './transfer.routes';

export interface TransferModuleDeps {
  db: Database;
  products: ProductService;
  stock: StockService;
  users: UserService;
  clock: Clock;
}

export const createTransferController = (deps: TransferModuleDeps) => new TransferController(new TransferService({ ...deps, repository: new DrizzleTransferRepository(deps.db) }));
