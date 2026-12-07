import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app';
import { loadConfig } from './config/env';
import { createDatabase } from './db/client';
import { systemClock } from './lib/clock';
import { createLogger } from './lib/logger';

/**
 * The entry when the API runs as a Vercel function: the Express app is the request handler.
 * The pool is created once per warm function and kept small, because every warm copy holds its own connections
 * (set DB_POOL_MAX to 1 or 2 there, and use Neon's pooled address).
 *
 * If the settings are wrong the function still answers, and says which setting (never its value), so the
 * problem shows in the browser instead of as a bare "function failed".
 */
let handler: (req: IncomingMessage, res: ServerResponse) => void;
try {
  const config = loadConfig();
  const { db } = createDatabase(config.DATABASE_URL, config.DB_POOL_MAX);
  const app = createApp({ config, db, logger: createLogger(config.LOG_LEVEL), clock: systemClock });
  handler = (req, res) => void app(req, res);
} catch (err) {
  const message = (err as Error).message;
  handler = (_req, res) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'misconfigured', message } }));
  };
}

export default handler!;
