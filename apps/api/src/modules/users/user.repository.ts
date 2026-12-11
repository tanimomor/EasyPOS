import type { Role } from '@easypos/shared';
import { and, eq } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { users } from './user.schema';

export type UserRow = typeof users.$inferSelect;
export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UserRepository {
  findByEmail(tenantId: string, email: string, tx?: Executor): Promise<UserRow | undefined>;
  findByLoginId(tenantId: string, customLoginId: string, tx?: Executor): Promise<UserRow | undefined>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<UserRow | undefined>;
  create(tenantId: string, data: NewUser, tx?: Executor): Promise<UserRow>;
  updatePasswordHash(tenantId: string, id: string, passwordHash: string, tx?: Executor): Promise<void>;
  updateLoginId(tenantId: string, id: string, customLoginId: string | null, tx?: Executor): Promise<UserRow | undefined>;
}

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(tenantId: string, email: string, tx: Executor = this.db) {
    const [row] = await tx
      .select()
      .from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.email, email)))
      .limit(1);
    return row;
  }

  async findByLoginId(tenantId: string, customLoginId: string, tx: Executor = this.db) {
    const [row] = await tx
      .select()
      .from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.customLoginId, customLoginId)))
      .limit(1);
    return row;
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx
      .select()
      .from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.id, id)))
      .limit(1);
    return row;
  }

  async create(tenantId: string, data: NewUser, tx: Executor = this.db) {
    const [row] = await tx
      .insert(users)
      .values({ ...data, tenantId })
      .returning();
    return row!;
  }

  async updatePasswordHash(tenantId: string, id: string, passwordHash: string, tx: Executor = this.db) {
    await tx.update(users).set({ passwordHash }).where(and(eq(users.tenantId, tenantId), eq(users.id, id)));
  }

  async updateLoginId(tenantId: string, id: string, customLoginId: string | null, tx: Executor = this.db) {
    const [row] = await tx.update(users).set({ customLoginId }).where(and(eq(users.tenantId, tenantId), eq(users.id, id))).returning();
    return row;
  }
}
