import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const BANK_TYPES = ['Bank/Card', 'Owner', 'Borrower & Lender'] as const;
export const BANK_PAY_MODES = ['Cash', 'Cheque', 'Online', 'Mobile Banking'] as const;
export const CHARGE_TYPES = ['Annual Fee', 'SMS Charge', 'Excise Duty', 'Service Charge', 'Other'] as const;

const mobile = z.string().trim().max(15).regex(/^(\+?[0-9]{6,15})?$/, 'Mobile must be 6 to 15 digits');

const bankPlain = {
  type: z.enum(BANK_TYPES),
  group: z.string().trim().max(60),
  accountName: z.string().trim().min(1, 'Account Name is required').max(160),
  accountNo: z.string().trim().min(1, 'Account No is required').max(60),
  address: z.string().trim().max(300),
  knownPerson: z.string().trim().max(160),
  designation: z.string().trim().max(80),
  mobile,
  opening: priceSchema,
  isDefault: z.boolean(),
  active: z.boolean(),
};
export const createBankSchema = z.object({
  ...bankPlain,
  type: bankPlain.type.default('Bank/Card'),
  group: bankPlain.group.default(''),
  address: bankPlain.address.default(''),
  knownPerson: bankPlain.knownPerson.default(''),
  designation: bankPlain.designation.default(''),
  mobile: bankPlain.mobile.default(''),
  opening: bankPlain.opening.default(0),
  isDefault: bankPlain.isDefault.default(false),
  active: bankPlain.active.default(true),
});
export type CreateBankDto = z.infer<typeof createBankSchema>;
export const updateBankSchema = z.object(bankPlain).partial();
export type UpdateBankDto = z.infer<typeof updateBankSchema>;

export interface BankDto extends CreateBankDto {
  id: string;
  /** Opening balance, plus every receive, minus every payment and charge. Worked out, never typed. */
  balance: number;
  entry: string;
  createdAt: string;
}

export const bankListQuerySchema = paginationQuerySchema.extend({ active: z.enum(['true', 'false']).optional() });
export type BankListQuery = z.infer<typeof bankListQuerySchema>;
export const bankIdParams = z.object({ id: idSchema });

export const BANK_ENTRY_DIRECTIONS = ['receive', 'payment', 'charge'] as const;
export type BankEntryDirection = (typeof BANK_ENTRY_DIRECTIONS)[number];

export const createBankEntrySchema = z.object({
  date: dateSchema,
  bankId: idSchema,
  payMode: z.enum(BANK_PAY_MODES).default('Cash'),
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
  remarks: z.string().trim().max(300).default(''),
  /** Only a bank charge has one. */
  chargeType: z.string().trim().max(40).default(''),
});
export type CreateBankEntryDto = z.infer<typeof createBankEntrySchema>;

export interface BankEntryDto {
  id: string;
  /** "BR-202612.1.1", "BP-..." or "BC-...", one count per direction. */
  invoiceNo: string;
  direction: BankEntryDirection;
  date: string;
  bankId: string;
  bankName: string;
  accountNo: string;
  address: string;
  payMode: string;
  amount: number;
  remarks: string;
  chargeType: string;
  entry: string;
  createdAt: string;
}

export const bankEntryListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type BankEntryListQuery = z.infer<typeof bankEntryListQuerySchema>;
