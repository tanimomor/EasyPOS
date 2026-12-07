import type { Role, UserDto } from '@easypos/shared';
import type { Executor } from '../../db/transaction';
import { ConflictError } from '../../lib/errors';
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
}
