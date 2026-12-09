import type { Database } from '../../db/client';
import type { ProductService } from '../products';
import type { StockService } from '../stock';
import type { UserService } from '../users';
import { StockAuditController } from './stock-audit.controller';
import { DrizzleStockAuditRepository } from './stock-audit.repository';
import { StockAuditService } from './stock-audit.service';

export { stockAuditRoutes } from './stock-audit.routes';
export { StockAuditService } from './stock-audit.service';

export const createStockAuditService = (deps: { db: Database; products: ProductService; stock: StockService; users: UserService }) =>
  new StockAuditService({ repository: new DrizzleStockAuditRepository(deps.db), products: deps.products, stock: deps.stock, users: deps.users });
export const createStockAuditController = (service: StockAuditService) => new StockAuditController(service);
