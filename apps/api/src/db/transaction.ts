import type { Database } from './client';

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** What a repository method runs its query on: the database, or the transaction a service started. */
export type Executor = Database | Transaction;

/** Runs `work` in one transaction. If it throws, nothing it did is kept. */
export function withTransaction<T>(db: Database, work: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(work);
}
