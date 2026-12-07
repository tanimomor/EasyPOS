import { eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { tenants } from './tenant.schema';

export type TenantRow = typeof tenants.$inferSelect;
export interface NewTenant {
  code: string;
  name: string;
}

/** The tenants table is the one place a method does not take a `tenantId`: it is the tenant. */
export interface TenantRepository {
  findByCode(code: string, tx?: Executor): Promise<TenantRow | undefined>;
  findById(id: string, tx?: Executor): Promise<TenantRow | undefined>;
  create(data: NewTenant, tx?: Executor): Promise<TenantRow>;
}

export class DrizzleTenantRepository implements TenantRepository {
  constructor(private readonly db: Database) {}

  async findByCode(code: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(tenants).where(eq(tenants.code, code)).limit(1);
    return row;
  }

  async findById(id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(tenants).where(eq(tenants.id, id)).limit(1);
    return row;
  }

  async create(data: NewTenant, tx: Executor = this.db) {
    const [row] = await tx.insert(tenants).values(data).returning();
    return row!;
  }
}
