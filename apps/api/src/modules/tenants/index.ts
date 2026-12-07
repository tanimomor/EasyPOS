import type { Database } from '../../db/client';
import { DrizzleTenantRepository } from './tenant.repository';
import { TenantService } from './tenant.service';

// What other modules may use: the service, and this one line that builds it.
export { TenantService } from './tenant.service';

export const createTenantService = (db: Database) => new TenantService(new DrizzleTenantRepository(db));
