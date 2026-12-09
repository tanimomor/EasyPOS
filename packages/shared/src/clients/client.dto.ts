import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';

export const CLIENT_TYPES = ['customer', 'supplier', 'both'] as const;
export type ClientType = (typeof CLIENT_TYPES)[number];

/** What a line of a client's account came from. */
export const CLIENT_ENTRY_KINDS = ['sale', 'sale-return', 'receipt', 'purchase', 'purchase-return', 'payment'] as const;
export type ClientEntryKind = (typeof CLIENT_ENTRY_KINDS)[number];

const text = (max: number) => z.string().trim().max(max).default('');
/** "YYYY-MM-DD" */
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-12-31');

export const createClientSchema = z.object({
  name: z.string().trim().min(1, 'Client Name is required').max(160),
  type: z.enum(CLIENT_TYPES, 'Client Type is required'),
  /** Customers only: Retail, Wholesale ... */
  category: text(40),
  mobile: z.string().trim().min(1, 'Mobile is required').regex(/^\+?[0-9]{6,15}$/, 'Mobile must be 6 to 15 digits'),
  address: text(300),
  openingBalance: priceSchema.default(0),
  creditLimit: priceSchema.default(0),
  district: text(60),
  thana: text(60),
  marketer: text(80),
  roadId: idSchema.nullable().default(null),
  note: text(500),
  active: z.boolean().default(true),
  bank: text(120),
  contactPerson: text(120),
  birthDate: dateSchema.or(z.literal('')).default(''),
});
export type CreateClientDto = z.infer<typeof createClientSchema>;

export interface ClientDto {
  id: string;
  /** "C-202612.1.1" */
  code: string;
  name: string;
  type: ClientType;
  category: string;
  mobile: string;
  address: string;
  openingBalance: number;
  creditLimit: number;
  district: string;
  thana: string;
  marketer: string;
  roadId: string | null;
  note: string;
  active: boolean;
  bank: string;
  contactPerson: string;
  birthDate: string;
  /** What the client owes us now (negative: we owe them). Worked out from the account lines; never typed in. */
  balance: number;
  entry: string;
  createdAt: string;
}

export const clientListQuerySchema = paginationQuerySchema.extend({
  /** Looks in name, mobile, address and client ID. */
  search: z.string().trim().max(100).optional(),
  /** "customer" and "supplier" also bring the clients who are both. */
  kind: z.enum(['customer', 'supplier']).optional(),
  district: z.string().trim().max(60).optional(),
  thana: z.string().trim().max(60).optional(),
  roadId: idSchema.optional(),
  active: z.enum(['true', 'false']).optional(),
  /** "due": only those who owe us, the biggest first. */
  sort: z.enum(['newest', 'due']).default('newest'),
});
export type ClientListQuery = z.infer<typeof clientListQuerySchema>;

export interface ClientStatsDto {
  customers: number;
  suppliers: number;
}

export const roadSchema = z.object({ name: z.string().trim().min(1, 'Road is required').max(80) });
export type RoadInputDto = z.infer<typeof roadSchema>;

export interface RoadDto {
  id: string;
  name: string;
}

export const createMembershipCardSchema = z
  .object({
    cardNo: z.string().trim().min(1, 'Card Number is required').max(64),
    date: dateSchema,
    clientId: idSchema,
    discount: z.number().int('Discount must be a whole number').min(1, 'Discount must be between 1 and 100').max(100, 'Discount must be between 1 and 100'),
    remarks: text(200),
    /** Empty for a card that never expires. */
    expires: dateSchema.or(z.literal('')).default(''),
  })
  .refine((c) => !c.expires || c.expires >= c.date, { path: ['expires'], message: 'The expiry date is before the card date' });
export type CreateMembershipCardDto = z.infer<typeof createMembershipCardSchema>;

export interface MembershipCardDto {
  id: string;
  cardNo: string;
  date: string;
  clientId: string;
  discount: number;
  remarks: string;
  expires: string;
}

/** A card as the list shows it: with the client it was issued to and who entered it. */
export interface MembershipCardRowDto extends MembershipCardDto {
  clientName: string;
  clientMobile: string;
  clientCode: string;
  entry: string;
}

export const cardListQuerySchema = paginationQuerySchema.extend({
  /** Looks in the client's name and mobile, the card number and the client ID. */
  search: z.string().trim().max(100).optional(),
});
export type CardListQuery = z.infer<typeof cardListQuerySchema>;
