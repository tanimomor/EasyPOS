import type { AttendanceListQuery } from '@easypos/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { attendance } from './payroll.schema';

export type AttendanceRow = typeof attendance.$inferSelect;
export type NewAttendance = Omit<typeof attendance.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type AttendanceFilter = Omit<AttendanceListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface AttendanceRepository {
  list(tenantId: string, filter: AttendanceFilter, tx?: Executor): Promise<{ rows: AttendanceRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<AttendanceRow | undefined>;
  findByDate(tenantId: string, date: string, tx?: Executor): Promise<AttendanceRow | undefined>;
  create(tenantId: string, data: NewAttendance, tx?: Executor): Promise<AttendanceRow>;
  update(tenantId: string, id: string, marks: unknown, tx?: Executor): Promise<AttendanceRow | undefined>;
}

export class DrizzleAttendanceRepository implements AttendanceRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: AttendanceFilter, tx: Executor = this.db) {
    const where = eq(attendance.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(attendance).where(where).orderBy(desc(attendance.date)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(attendance).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(attendance).where(and(eq(attendance.tenantId, tenantId), eq(attendance.id, id))).limit(1);
    return row;
  }

  async findByDate(tenantId: string, date: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(attendance).where(and(eq(attendance.tenantId, tenantId), eq(attendance.date, date))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewAttendance, tx: Executor = this.db) {
    const [row] = await tx.insert(attendance).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, marks: unknown, tx: Executor = this.db) {
    const [row] = await tx.update(attendance).set({ marks }).where(and(eq(attendance.tenantId, tenantId), eq(attendance.id, id))).returning();
    return row;
  }
}
