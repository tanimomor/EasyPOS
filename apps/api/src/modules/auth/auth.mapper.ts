import type { AuthResponseDto, MeResponseDto, TenantDto, UserDto } from '@easypos/shared';
import { ROLE_PERMISSIONS } from '@easypos/shared';

export const toAuthResponse = (
  user: UserDto,
  tenant: TenantDto,
  tokens: { accessToken: string; refreshToken: string; expiresIn: number },
): AuthResponseDto => ({ user, tenant, ...tokens });

export const toMeResponse = (user: UserDto, tenant: TenantDto): MeResponseDto => ({
  user,
  tenant,
  permissions: [...ROLE_PERMISSIONS[user.role]],
});
