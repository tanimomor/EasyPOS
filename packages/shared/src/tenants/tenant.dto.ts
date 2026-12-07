import { z } from 'zod';

/** The shop code: small letters, digits and single hyphens. It is part of the sign-in and never changes. */
export const shopCodeSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, 'Use small letters, digits and hyphens, starting with a letter')
  .min(3)
  .max(30);

export const TENANT_STATUSES = ['active', 'suspended'] as const;

export interface TenantDto {
  id: string;
  code: string;
  name: string;
  status: (typeof TENANT_STATUSES)[number];
  createdAt: string;
}
