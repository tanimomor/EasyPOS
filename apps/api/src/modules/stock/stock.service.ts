import type { Executor } from '../../db/transaction';
import type { NewMovement, StockRepository } from './stock.repository';

export class StockService {
  constructor(private readonly repository: StockRepository) {}

  /** The stock of each item: the sum of its movements. An item with none has 0. */
  async balances(tenantId: string, productIds: string[]): Promise<Map<string, number>> {
    const found = await this.repository.balances(tenantId, productIds);
    return new Map(productIds.map((id) => [id, found.get(id) ?? 0]));
  }

  /** Adds lines. Call it inside the transaction of whatever caused them. */
  record(tenantId: string, movements: NewMovement[], tx?: Executor): Promise<void> {
    return this.repository.add(tenantId, movements, tx);
  }
}
