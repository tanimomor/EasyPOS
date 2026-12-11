import type { AuthResponseDto, LoginDto, MeResponseDto, RefreshDto, RegisterShopDto, TenantDto, UserDto } from '@easypos/shared';
import type { Config } from '../../config/env';
import type { Database } from '../../db/client';
import { withTransaction, type Executor } from '../../db/transaction';
import { UnauthorizedError } from '../../lib/errors';
import type { Clock } from '../../lib/clock';
import { signAccessToken } from '../../lib/jwt';
import { newRefreshToken, sha256 } from '../../lib/tokens';
import type { TenantService } from '../tenants';
import type { UserService } from '../users';
import { toAuthResponse, toMeResponse } from './auth.mapper';
import type { AuthRepository } from './auth.repository';

export interface AuthServiceDeps {
  db: Database;
  repository: AuthRepository;
  tenants: TenantService;
  users: UserService;
  config: Pick<Config, 'JWT_SECRET' | 'ACCESS_TOKEN_TTL_SECONDS' | 'REFRESH_TOKEN_TTL_DAYS'>;
  clock: Clock;
}

const WRONG_CREDENTIALS = 'Wrong shop code, email or password';

export class AuthService {
  constructor(private readonly deps: AuthServiceDeps) {}

  /** Opens a shop and its owner together: either both exist afterwards or neither. */
  async registerShop(input: RegisterShopDto): Promise<AuthResponseDto> {
    return withTransaction(this.deps.db, async (tx) => {
      const tenant = await this.deps.tenants.create({ code: input.shopCode, name: input.shopName }, tx);
      const user = await this.deps.users.create(tenant.id, { name: input.ownerName, email: input.email, password: input.password, role: 'owner' }, tx);
      return this.issueTokens(tenant, user, tx);
    });
  }

  async login(input: LoginDto): Promise<AuthResponseDto> {
    const tenant = await this.deps.tenants.findByCode(input.shopCode);
    // The same answer for every kind of mistake, so the reply does not say which shops or emails exist.
    if (!tenant || tenant.status !== 'active') throw new UnauthorizedError(WRONG_CREDENTIALS, 'invalid_credentials');
    const user = await this.deps.users.verifyByIdentifier(tenant.id, input.email, input.password);
    if (!user) throw new UnauthorizedError(WRONG_CREDENTIALS, 'invalid_credentials');
    if (user.status !== 'active') throw new UnauthorizedError('This account is blocked', 'account_blocked');
    return this.issueTokens(tenant, user);
  }

  /**
   * Each refresh token works once. Showing one a second time means it leaked, so every session of
   * that person is ended.
   */
  async refresh(input: RefreshDto): Promise<AuthResponseDto> {
    const { repository, clock } = this.deps;
    const row = await repository.findByHash(sha256(input.refreshToken));
    if (!row) throw new UnauthorizedError('Session not found', 'invalid_refresh_token');
    if (row.revokedAt) {
      await repository.revokeAllForUser(row.tenantId, row.userId);
      throw new UnauthorizedError('This session was already used. Sign in again.', 'refresh_token_reused');
    }
    if (row.expiresAt <= clock.now()) throw new UnauthorizedError('Session expired', 'invalid_refresh_token');

    return withTransaction(this.deps.db, async (tx) => {
      if (!(await repository.revoke(row.id, tx))) {
        throw new UnauthorizedError('This session was already used. Sign in again.', 'refresh_token_reused');
      }
      const tenant = await this.deps.tenants.getById(row.tenantId);
      const user = await this.deps.users.getById(row.tenantId, row.userId);
      if (!tenant || tenant.status !== 'active' || !user || user.status !== 'active') {
        throw new UnauthorizedError('Account is not active', 'account_inactive');
      }
      return this.issueTokens(tenant, user, tx);
    });
  }

  /** Ends one session. Safe to call twice. */
  async logout(input: RefreshDto): Promise<void> {
    const row = await this.deps.repository.findByHash(sha256(input.refreshToken));
    if (row) await this.deps.repository.revoke(row.id);
  }

  async me(auth: { userId: string; tenantId: string }): Promise<MeResponseDto> {
    const [user, tenant] = await Promise.all([this.deps.users.getById(auth.tenantId, auth.userId), this.deps.tenants.getById(auth.tenantId)]);
    if (!user || !tenant) throw new UnauthorizedError();
    return toMeResponse(user, tenant);
  }

  async changePassword(auth: { userId: string; tenantId: string }, currentPassword: string, newPassword: string): Promise<void> {
    await this.deps.users.changePassword(auth.tenantId, auth.userId, currentPassword, newPassword);
  }

  async setLoginId(auth: { userId: string; tenantId: string }, customLoginId: string, password: string): Promise<UserDto> {
    return this.deps.users.setLoginId(auth.tenantId, auth.userId, customLoginId, password);
  }

  async removeLoginId(auth: { userId: string; tenantId: string }): Promise<UserDto> {
    return this.deps.users.removeLoginId(auth.tenantId, auth.userId);
  }

  private async issueTokens(tenant: TenantDto, user: UserDto, tx?: Executor): Promise<AuthResponseDto> {
    const { config, clock, repository } = this.deps;
    const refreshToken = newRefreshToken();
    await repository.save(tenant.id, { userId: user.id, tokenHash: sha256(refreshToken), expiresAt: new Date(clock.now().getTime() + config.REFRESH_TOKEN_TTL_DAYS * 86_400_000) }, tx);
    const accessToken = signAccessToken({ sub: user.id, tid: tenant.id, role: user.role }, config.JWT_SECRET, config.ACCESS_TOKEN_TTL_SECONDS);
    return toAuthResponse(user, tenant, { accessToken, refreshToken, expiresIn: config.ACCESS_TOKEN_TTL_SECONDS });
  }
}
