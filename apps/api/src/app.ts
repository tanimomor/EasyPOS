import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { matchesOrigin } from './config/cors';
import { isDatabaseUp } from './db/health';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { requestLogger } from './middleware/request-logger';
import { buildRouter, type AppDeps } from './routes';

export type { AppDeps };

export function createApp(deps: AppDeps): Express {
  const { config, db, logger } = deps;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestLogger(logger));
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => callback(null, !origin || matchesOrigin(origin, config.corsOrigins)),
      exposedHeaders: ['x-request-id'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', async (_req, res) => {
    const up = await isDatabaseUp(db);
    res.status(up ? 200 : 503).json({ status: up ? 'ok' : 'degraded', time: new Date().toISOString() });
  });

  app.use('/api', buildRouter(deps));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}
