import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { notes } from './note.schema';

export type NoteRow = typeof notes.$inferSelect;
export type NewNote = Omit<typeof notes.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type NoteChange = Partial<NewNote>;
export interface NoteFilter {
  limit: number;
  offset: number;
}

export interface NoteRepository {
  list(tenantId: string, filter: NoteFilter, tx?: Executor): Promise<{ rows: NoteRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<NoteRow | undefined>;
  create(tenantId: string, data: NewNote, tx?: Executor): Promise<NoteRow>;
  update(tenantId: string, id: string, data: NoteChange, tx?: Executor): Promise<NoteRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleNoteRepository implements NoteRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: NoteFilter, tx: Executor = this.db) {
    const where = eq(notes.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(notes).where(where).orderBy(desc(notes.pinned), desc(notes.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(notes).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(notes).where(and(eq(notes.tenantId, tenantId), eq(notes.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewNote, tx: Executor = this.db) {
    const [row] = await tx.insert(notes).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: NoteChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(notes).set(data).where(and(eq(notes.tenantId, tenantId), eq(notes.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(notes).where(and(eq(notes.tenantId, tenantId), eq(notes.id, id))).returning({ id: notes.id });
    return rows.length > 0;
  }
}
