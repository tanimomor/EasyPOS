import { createApp } from './app';
import { loadConfig } from './config/env';
import { createDatabase } from './db/client';
import { systemClock } from './lib/clock';
import { createLogger } from './lib/logger';

/**
 * The entry when the API runs as a Vercel function: the Express app itself is the request handler.
 * The pool is created once per warm function and kept small, because every warm copy holds its own connections
 * (set DB_POOL_MAX to 1 or 2 there, and use Neon's pooled address).
 */
const config = loadConfig();
const { db } = createDatabase(config.DATABASE_URL, config.DB_POOL_MAX);

export default createApp({ config, db, logger: createLogger(config.LOG_LEVEL), clock: systemClock });
