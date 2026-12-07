import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { loadConfig } from '../config/env';
import { createLogger } from '../lib/logger';
import { createDatabase } from './client';

/** Applies the migrations in ./drizzle. Run from the API folder: `npm run db:migrate`. */
async function main() {
  const config = loadConfig();
  const logger = createLogger(config.LOG_LEVEL);
  // A migration should not go through a connection pooler: use the direct address when one is given.
  const { db, pool } = createDatabase(process.env.DATABASE_URL_UNPOOLED || config.DATABASE_URL, 1);
  try {
    await migrate(db, { migrationsFolder: path.resolve(process.cwd(), 'drizzle') });
    logger.info('migrations applied');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  process.stderr.write(`migration failed: ${(err as Error).message}\n`);
  process.exit(1);
});
