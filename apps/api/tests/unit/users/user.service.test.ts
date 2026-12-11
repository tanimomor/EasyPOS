import { describe, expect, it } from 'vitest';
import { ConflictError } from '../../../src/lib/errors';
import type { NewUser, UserRepository, UserRow } from '../../../src/modules/users/user.repository';
import { UserService } from '../../../src/modules/users/user.service';

/** A repository that keeps rows in memory: the service is tested with no database. */
class FakeUserRepository implements UserRepository {
  rows: UserRow[] = [];
  async findByEmail(tenantId: string, email: string) {
    return this.rows.find((r) => r.tenantId === tenantId && r.email === email);
  }
  async findByLoginId(tenantId: string, customLoginId: string) {
    return this.rows.find((r) => r.tenantId === tenantId && r.customLoginId === customLoginId);
  }
  async findById(tenantId: string, id: string) {
    return this.rows.find((r) => r.tenantId === tenantId && r.id === id);
  }
  async create(tenantId: string, data: NewUser) {
    const row: UserRow = { id: `user-${this.rows.length + 1}`, tenantId, customLoginId: null, status: 'active', createdAt: new Date(), updatedAt: new Date(), ...data };
    this.rows.push(row);
    return row;
  }
  async updatePasswordHash(tenantId: string, id: string, passwordHash: string) {
    const row = this.rows.find((r) => r.tenantId === tenantId && r.id === id);
    if (row) row.passwordHash = passwordHash;
  }
  async updateLoginId(tenantId: string, id: string, customLoginId: string | null) {
    const row = this.rows.find((r) => r.tenantId === tenantId && r.id === id);
    if (row) row.customLoginId = customLoginId;
    return row;
  }
}

const input = { name: 'Rahim', email: 'rahim@example.com', password: 'a-long-test-password', role: 'owner' } as const;

describe('UserService', () => {
  it('stores a hash, never the password, and returns no hash', async () => {
    const repository = new FakeUserRepository();
    const dto = await new UserService(repository).create('shop-1', input);
    expect(repository.rows[0]!.passwordHash).not.toContain('a-long-test-password');
    expect(dto).not.toHaveProperty('passwordHash');
    expect(dto).toMatchObject({ email: 'rahim@example.com', role: 'owner', status: 'active' });
  });

  it('refuses the same email twice in one shop, but allows it in another', async () => {
    const service = new UserService(new FakeUserRepository());
    await service.create('shop-1', input);
    await expect(service.create('shop-1', input)).rejects.toBeInstanceOf(ConflictError);
    await expect(service.create('shop-2', input)).resolves.toMatchObject({ email: 'rahim@example.com' });
  });

  it('checks credentials only inside the shop asked', async () => {
    const service = new UserService(new FakeUserRepository());
    await service.create('shop-1', input);
    expect(await service.verifyCredentials('shop-1', input.email, input.password)).toMatchObject({ email: input.email });
    expect(await service.verifyCredentials('shop-1', input.email, 'wrong-password')).toBeNull();
    expect(await service.verifyCredentials('shop-2', input.email, input.password)).toBeNull();
  });
});
