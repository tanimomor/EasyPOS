import { and, eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { settings } from './setting.schema';

export interface SettingRepository {
  get(tenantId: string, key: string, tx?: Executor): Promise<unknown | undefined>;
  put(tenantId: string, key: string, value: unknown, tx?: Executor): Promise<void>;
}

export class DrizzleSettingRepository implements SettingRepository {
  constructor(private readonly db: Database) {}

  async get(tenantId: string, key: string, tx: Executor = this.db) {
    const [row] = await tx.select({ value: settings.value }).from(settings).where(and(eq(settings.tenantId, tenantId), eq(settings.key, key))).limit(1);
    return row?.value;
  }

  async put(tenantId: string, key: string, value: unknown, tx: Executor = this.db) {
    await tx.insert(settings).values({ tenantId, key, value }).onConflictDoUpdate({ target: [settings.tenantId, settings.key], set: { value } });
  }
}
