import type { CreateListOptionDto } from '@easypos/shared';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { listOptions, settings } from './setting.schema';

export type ListOptionRow = typeof listOptions.$inferSelect;

export interface SettingRepository {
  get(tenantId: string, key: string, tx?: Executor): Promise<unknown | undefined>;
  put(tenantId: string, key: string, value: unknown, tx?: Executor): Promise<void>;
  /** Oldest first. */
  listOptions(tenantId: string, tx?: Executor): Promise<ListOptionRow[]>;
  /** Undefined when the list already has the name, whatever its letter case. */
  addOption(tenantId: string, data: CreateListOptionDto, tx?: Executor): Promise<ListOptionRow | undefined>;
}

export class DrizzleSettingRepository implements SettingRepository {
  constructor(private readonly db: Database) {}

  async get(tenantId: string, key: string, tx: Executor = this.db) {
    const [row] = await tx.select({ value: settings.value }).from(settings).where(and(eq(settings.tenantId, tenantId), eq(settings.key, key))).limit(1);
    return row?.value;
  }

  listOptions(tenantId: string, tx: Executor = this.db) {
    return tx.select().from(listOptions).where(eq(listOptions.tenantId, tenantId)).orderBy(asc(listOptions.createdAt), sql`${listOptions.id}`);
  }

  async addOption(tenantId: string, data: CreateListOptionDto, tx: Executor = this.db) {
    const [row] = await tx.insert(listOptions).values({ ...data, tenantId }).onConflictDoNothing().returning();
    return row;
  }

  async put(tenantId: string, key: string, value: unknown, tx: Executor = this.db) {
    await tx.insert(settings).values({ tenantId, key, value }).onConflictDoUpdate({ target: [settings.tenantId, settings.key], set: { value } });
  }
}
