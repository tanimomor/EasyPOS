import { z } from 'zod';
import { ROLES } from '../common/permissions';

export const USER_STATUSES = ['active', 'blocked'] as const;

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
/** At least 4 characters, as the owner asked. */
export const passwordSchema = z.string().min(4, 'Use at least 4 characters').max(128);

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: (typeof ROLES)[number];
  status: (typeof USER_STATUSES)[number];
  createdAt: string;
}
