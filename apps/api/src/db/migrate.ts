import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createLogger } from '../lib/logger';
import { createDatabase } from './client';

/** Applies the migrations in ./drizzle. Run from the API folder: `npm run db:migrate`. */
async function main() {
  // Only the database address is needed, so a build can migrate before the other settings are set.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const logger = createLogger(process.env.LOG_LEVEL ?? 'info');
  // A migration should not go through a connection pooler: use the direct address when one is given.
  const { db, pool } = createDatabase(url, 1);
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
