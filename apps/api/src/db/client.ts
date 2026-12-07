import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;

export function createDatabase(url: string, poolMax: number): { db: Database; pool: Pool } {
  const pool = new Pool({ connectionString: url, max: poolMax });
  return { db: drizzle(pool, { schema }), pool };
}
