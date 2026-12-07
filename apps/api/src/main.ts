import { createApp } from './app';
import { loadConfig } from './config/env';
import { createDatabase } from './db/client';
import { systemClock } from './lib/clock';
import { createLogger } from './lib/logger';

async function main() {
  const config = loadConfig();
  const logger = createLogger(config.LOG_LEVEL);
  const { db, pool } = createDatabase(config.DATABASE_URL, config.DB_POOL_MAX);
  const app = createApp({ config, db, logger, clock: systemClock });

  const server = app.listen(config.PORT, () => logger.info(`api listening on :${config.PORT}`));

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'shutting down');
    server.close(() => void pool.end().then(() => process.exit(0)));
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  process.stderr.write(`failed to start: ${(err as Error).message}\n`);
  process.exit(1);
});
