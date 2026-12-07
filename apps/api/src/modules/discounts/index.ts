import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { ProductService } from '../products';
import { DiscountController } from './discount.controller';
import { DrizzleDiscountRepository } from './discount.repository';
import { DiscountService } from './discount.service';

export { discountRoutes } from './discount.routes';

export const createDiscountController = (db: Database, products: ProductService, clock: Clock) =>
  new DiscountController(new DiscountService(new DrizzleDiscountRepository(db), products, clock));
