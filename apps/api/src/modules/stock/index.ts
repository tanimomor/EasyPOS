import type { Database } from '../../db/client';
import { DrizzleStockRepository } from './stock.repository';
import { StockService } from './stock.service';

export { StockService } from './stock.service';
export type { NewMovement } from './stock.repository';

export const createStockService = (db: Database) => new StockService(new DrizzleStockRepository(db));
