import { Router } from 'express';
import type { Config } from './config/env';
import type { Database } from './db/client';
import type { Clock } from './lib/clock';
import type { Logger } from './lib/logger';
import { authenticate } from './middleware/authenticate';
import { authRateLimit } from './middleware/rate-limit';
import { authRoutes, createAuthController } from './modules/auth';
import { createTenantService } from './modules/tenants';
import { createUserService } from './modules/users';

export interface AppDeps {
  config: Config;
  db: Database;
  logger: Logger;
  clock: Clock;
}

/** Where the parts are put together: each module's service gets its repository here, once. */
export function buildRouter({ config, db, clock }: AppDeps): Router {
  const tenants = createTenantService(db);
  const users = createUserService(db);
  const auth = createAuthController({ db, config, clock, tenants, users });

  const router = Router();
  router.use('/auth', authRoutes({ controller: auth, authenticate: authenticate(config.JWT_SECRET), limiter: authRateLimit(config) }));
  return router;
}
