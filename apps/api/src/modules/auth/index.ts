import type { Config } from '../../config/env';
import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { TenantService } from '../tenants';
import type { UserService } from '../users';
import { AuthController } from './auth.controller';
import { DrizzleAuthRepository } from './auth.repository';
import { AuthService } from './auth.service';

export { authRoutes } from './auth.routes';

export interface AuthModuleDeps {
  db: Database;
  config: Config;
  clock: Clock;
  tenants: TenantService;
  users: UserService;
}

export function createAuthController({ db, config, clock, tenants, users }: AuthModuleDeps): AuthController {
  const service = new AuthService({ db, config, clock, tenants, users, repository: new DrizzleAuthRepository(db) });
  return new AuthController(service);
}
