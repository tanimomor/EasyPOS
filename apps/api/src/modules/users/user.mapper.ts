import type { UserDto } from '@easypos/shared';
import type { UserRow } from './user.repository';

/** The password hash never leaves the module. */
export const toUserDto = (row: UserRow): UserDto => ({
  id: row.id,
  name: row.name,
  email: row.email,
  customLoginId: row.customLoginId,
  role: row.role,
  status: row.status,
  createdAt: row.createdAt.toISOString(),
});
