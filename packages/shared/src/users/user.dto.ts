import { z } from 'zod';
import { ROLES } from '../common/permissions';

export const USER_STATUSES = ['active', 'blocked'] as const;

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
/** At least 4 characters, as the owner asked. */
export const passwordSchema = z.string().min(4, 'Use at least 4 characters').max(128);
/** An alternate sign-in ID, used instead of the email; letters, digits, dot, dash or underscore. */
export const customLoginIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_.-]{2,29}$/, 'Use 3 to 30 letters, digits, dot, dash or underscore, starting with a letter or digit');

export interface UserDto {
  id: string;
  name: string;
  email: string;
  customLoginId: string | null;
  role: (typeof ROLES)[number];
  status: (typeof USER_STATUSES)[number];
  createdAt: string;
}

export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema });
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

export const setLoginIdSchema = z.object({ customLoginId: customLoginIdSchema, password: z.string().min(1).max(128) });
export type SetLoginIdDto = z.infer<typeof setLoginIdSchema>;
