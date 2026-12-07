import { z } from 'zod';
import { ROLES } from '../common/permissions';

export const USER_STATUSES = ['active', 'blocked'] as const;

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
/** Long on purpose: anyone who signs in can see money and stock. */
export const passwordSchema = z.string().min(10, 'Use at least 10 characters').max(128);

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: (typeof ROLES)[number];
  status: (typeof USER_STATUSES)[number];
  createdAt: string;
}
