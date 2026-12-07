import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { refreshTokens } from './auth.schema';

export type RefreshTokenRow = typeof refreshTokens.$inferSelect;
export interface NewRefreshToken {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface AuthRepository {
  save(tenantId: string, data: NewRefreshToken, tx?: Executor): Promise<void>;
  /** Looked up by the token itself: it is how we learn whose it is, so no `tenantId` yet. */
  findByHash(tokenHash: string, tx?: Executor): Promise<RefreshTokenRow | undefined>;
  /** True if this call is the one that revoked it, so two parallel refreshes cannot both win. */
  revoke(id: string, tx?: Executor): Promise<boolean>;
  revokeAllForUser(tenantId: string, userId: string, tx?: Executor): Promise<void>;
}

export class DrizzleAuthRepository implements AuthRepository {
  constructor(private readonly db: Database) {}

  async save(tenantId: string, data: NewRefreshToken, tx: Executor = this.db) {
    await tx.insert(refreshTokens).values({ ...data, tenantId });
  }

  async findByHash(tokenHash: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(refreshTokens).where(eq(refreshTokens.tokenHash, tokenHash)).limit(1);
    return row;
  }

  async revoke(id: string, tx: Executor = this.db) {
    const rows = await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    return rows.length === 1;
  }

  async revokeAllForUser(tenantId: string, userId: string, tx: Executor = this.db) {
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.tenantId, tenantId), eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  }
}
