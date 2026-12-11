import { z } from 'zod';
import { shopCodeSchema, type TenantDto } from '../tenants/tenant.dto';
import { emailSchema, passwordSchema, type UserDto } from '../users/user.dto';

/** Open a new shop and its first (owner) account. */
export const registerShopSchema = z.object({
  shopName: z.string().trim().min(2).max(80),
  shopCode: shopCodeSchema,
  ownerName: z.string().trim().min(1).max(80),
  email: emailSchema,
  password: passwordSchema,
});
export type RegisterShopDto = z.infer<typeof registerShopSchema>;

export const loginSchema = z.object({
  shopCode: shopCodeSchema,
  // An email, or a custom login ID set up from Change Password; the server tries both.
  email: z.string().trim().min(1).max(160),
  // Not the password rules: a sign-in only checks what was set.
  password: z.string().min(1).max(128),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({ refreshToken: z.string().min(20).max(200) });
export type RefreshDto = z.infer<typeof refreshSchema>;

export interface AuthResponseDto {
  user: UserDto;
  tenant: TenantDto;
  accessToken: string;
  refreshToken: string;
  /** Seconds the access token lives. */
  expiresIn: number;
}

export interface MeResponseDto {
  user: UserDto;
  tenant: TenantDto;
  permissions: string[];
}
