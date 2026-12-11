import type { Role, UserDto } from '@easypos/shared';
import type { Executor } from '../../db/transaction';
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors';
import { hashPassword, verifyPassword } from '../../lib/password';
import { toUserDto } from './user.mapper';
import type { UserRepository } from './user.repository';

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export class UserService {
  private dummyHash: Promise<string> | undefined;

  constructor(private readonly repository: UserRepository) {}

  async create(tenantId: string, input: CreateUserInput, tx?: Executor): Promise<UserDto> {
    if (await this.repository.findByEmail(tenantId, input.email, tx)) {
      throw new ConflictError('email_taken', 'Someone in this shop already uses this email');
    }
    const passwordHash = await hashPassword(input.password);
    const row = await this.repository.create(tenantId, { name: input.name, email: input.email, passwordHash, role: input.role }, tx);
    return toUserDto(row);
  }

  /**
   * The user, if the email and password are right; otherwise null. A wrong email takes as long as a
   * wrong password, so the answer time does not say which emails exist.
   */
  async verifyCredentials(tenantId: string, email: string, password: string): Promise<UserDto | null> {
    const row = await this.repository.findByEmail(tenantId, email);
    this.dummyHash ??= hashPassword('not-a-real-password');
    const matches = await verifyPassword(password, row?.passwordHash ?? (await this.dummyHash));
    return row && matches ? toUserDto(row) : null;
  }

  async getById(tenantId: string, id: string): Promise<UserDto | null> {
    const row = await this.repository.findById(tenantId, id);
    return row ? toUserDto(row) : null;
  }

  /** The user an identifier (email, or a custom login ID) and password belong to; null if either is wrong. */
  async verifyByIdentifier(tenantId: string, identifier: string, password: string): Promise<UserDto | null> {
    const asEmail = identifier.trim().toLowerCase();
    const row = (await this.repository.findByEmail(tenantId, asEmail)) ?? (await this.repository.findByLoginId(tenantId, asEmail));
    this.dummyHash ??= hashPassword('not-a-real-password');
    const matches = await verifyPassword(password, row?.passwordHash ?? (await this.dummyHash));
    return row && matches ? toUserDto(row) : null;
  }

  async changePassword(tenantId: string, userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const row = await this.repository.findById(tenantId, userId);
    if (!row || !(await verifyPassword(currentPassword, row.passwordHash))) {
      throw new BadRequestError('wrong_password', 'The current password is not right');
    }
    await this.repository.updatePasswordHash(tenantId, userId, await hashPassword(newPassword));
  }

  /** Sets (or changes) the custom login ID, once the current password is given back to confirm it. */
  async setLoginId(tenantId: string, userId: string, customLoginId: string, password: string): Promise<UserDto> {
    const row = await this.repository.findById(tenantId, userId);
    if (!row || !(await verifyPassword(password, row.passwordHash))) {
      throw new BadRequestError('wrong_password', 'The current password is not right');
    }
    const taken = await this.repository.findByLoginId(tenantId, customLoginId);
    if (taken && taken.id !== userId) throw new ConflictError('login_id_taken', 'This ID is already in use in this shop');
    const saved = await this.repository.updateLoginId(tenantId, userId, customLoginId);
    return toUserDto(saved!);
  }

  async removeLoginId(tenantId: string, userId: string): Promise<UserDto> {
    const saved = await this.repository.updateLoginId(tenantId, userId, null);
    if (!saved) throw new NotFoundError('User');
    return toUserDto(saved);
  }
}
