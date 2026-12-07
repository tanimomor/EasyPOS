import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDatabase } from '../src/db/client';
import { testEnv } from '../vitest.config.mts';

/** Brings the test database up to date once before all tests. Needs `docker compose up -d` from the project root. */
export default async function setup() {
  const { db, pool } = createDatabase(testEnv.DATABASE_URL, 1);
  try {
    await migrate(db, { migrationsFolder: path.resolve(__dirname, '../drizzle') });
  } finally {
    await pool.end();
  }
}
