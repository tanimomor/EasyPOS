import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { mbServices } from './mobile-banking.schema';

export type MbServiceRow = typeof mbServices.$inferSelect;
export type NewMbService = Omit<typeof mbServices.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type MbServiceChange = Partial<NewMbService>;

export interface MbServiceRepository {
  list(tenantId: string, tx?: Executor): Promise<MbServiceRow[]>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<MbServiceRow | undefined>;
  create(tenantId: string, data: NewMbService, tx?: Executor): Promise<MbServiceRow>;
  update(tenantId: string, id: string, data: MbServiceChange, tx?: Executor): Promise<MbServiceRow | undefined>;
}

export class DrizzleMbServiceRepository implements MbServiceRepository {
  constructor(private readonly db: Database) {}

  list(tenantId: string, tx: Executor = this.db) {
    return tx.select().from(mbServices).where(eq(mbServices.tenantId, tenantId)).orderBy(asc(mbServices.order), asc(mbServices.createdAt));
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(mbServices).where(and(eq(mbServices.tenantId, tenantId), eq(mbServices.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewMbService, tx: Executor = this.db) {
    const [row] = await tx.insert(mbServices).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: MbServiceChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(mbServices).set(data).where(and(eq(mbServices.tenantId, tenantId), eq(mbServices.id, id))).returning();
    return row;
  }
}

