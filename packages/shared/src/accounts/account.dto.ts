import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const ACCOUNT_ITEM_TYPES = ['Income', 'Expense'] as const;
export const ACCOUNT_PAY_TYPES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'] as const;

const itemPlain = {
  name: z.string().trim().min(1, 'Item Name is required').max(160),
  type: z.enum(ACCOUNT_ITEM_TYPES),
  group: z.string().trim().max(60),
  opening: priceSchema,
  amount: priceSchema,
  remindDays: z.string().trim().max(10),
  active: z.boolean(),
  auto: z.boolean(),
};
export const createAccountItemSchema = z.object({ ...itemPlain, group: itemPlain.group.default(''), opening: itemPlain.opening.default(0), amount: itemPlain.amount.default(0), remindDays: itemPlain.remindDays.default(''), active: itemPlain.active.default(true), auto: itemPlain.auto.default(false) });
export type CreateAccountItemDto = z.infer<typeof createAccountItemSchema>;
export const updateAccountItemSchema = z.object(itemPlain).partial();
export type UpdateAccountItemDto = z.infer<typeof updateAccountItemSchema>;
export interface AccountItemDto extends CreateAccountItemDto {
  id: string;
  itemId: number;
  createdAt: string;
}
export const accountItemListQuerySchema = paginationQuerySchema.extend({ type: z.enum(ACCOUNT_ITEM_TYPES).optional(), search: z.string().trim().max(100).optional() });
export type AccountItemListQuery = z.infer<typeof accountItemListQuerySchema>;
export const accountItemIdParams = z.object({ id: idSchema });

export const VOUCHER_DIRECTIONS = ['income', 'expense'] as const;
export type VoucherDirection = (typeof VOUCHER_DIRECTIONS)[number];
export const EXPENSE_TYPES = ['Official Expense', 'Personal Expense'] as const;

export const voucherLineSchema = z.object({
  name: z.string().trim().min(1).max(160),
  qty: z.number().int().min(1).default(1),
  price: priceSchema,
});
export type VoucherLineDto = z.infer<typeof voucherLineSchema>;

export const createVoucherSchema = z.object({
  date: dateSchema,
  invoiceType: z.string().trim().max(40).default(''),
  payType: z.enum(ACCOUNT_PAY_TYPES).default('Cash'),
  bankName: z.string().trim().max(160).default(''),
  note: z.string().trim().max(300).default(''),
  cash: priceSchema.default(0),
  lines: z.array(voucherLineSchema).min(1, 'Add at least one item'),
});
export type CreateVoucherDto = z.infer<typeof createVoucherSchema>;

export interface VoucherLineOutDto extends VoucherLineDto {
  amount: number;
}
export interface VoucherDto extends CreateVoucherDto {
  id: string;
  /** "IN-202612.1" for an income, "E-202612.1" for an expense. */
  invoice: string;
  direction: VoucherDirection;
  lines: VoucherLineOutDto[];
  itemNames: string;
  /** The lines' qty times price, added up. Worked out, never typed. */
  total: number;
  entry: string;
  createdAt: string;
}
export const voucherListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional(), from: dateSchema.optional(), to: dateSchema.optional() });
export type VoucherListQuery = z.infer<typeof voucherListQuerySchema>;
export const voucherIdParams = z.object({ id: idSchema });

export const ITEM_WISE_DIRECTIONS = ['income', 'expense'] as const;
export type ItemWiseDirection = (typeof ITEM_WISE_DIRECTIONS)[number];

export const createItemWiseSchema = z.object({
  date: dateSchema,
  clientCode: z.string().trim().max(40).default(''),
  clientName: z.string().trim().min(1, 'Search Client is required').max(160),
  address: z.string().trim().max(300).default(''),
  mobile: z.string().trim().max(15).default(''),
  itemCode: z.string().trim().max(40).default(''),
  itemName: z.string().trim().max(160).default(''),
  mode: z.enum(ACCOUNT_PAY_TYPES).default('Cash'),
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
  discount: priceSchema.default(0),
  profit: z.boolean().default(false),
  remarks: z.string().trim().max(300).default(''),
});
export type CreateItemWiseDto = z.infer<typeof createItemWiseSchema>;
export interface ItemWiseDto extends CreateItemWiseDto {
  id: string;
  invoice: string;
  direction: ItemWiseDirection;
  entry: string;
  createdAt: string;
}
export const itemWiseListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional(), from: dateSchema.optional(), to: dateSchema.optional() });
export type ItemWiseListQuery = z.infer<typeof itemWiseListQuerySchema>;

export const createOtherBillSchema = z.object({
  date: dateSchema,
  name: z.string().trim().max(160).default(''),
  address: z.string().trim().max(300).default(''),
  mobile: z.string().trim().max(15).default(''),
  remarks: z.string().trim().max(300).default(''),
  cash: priceSchema.default(0),
  lines: z.array(voucherLineSchema).min(1, 'Add at least one item'),
});
export type CreateOtherBillDto = z.infer<typeof createOtherBillSchema>;
export interface OtherBillDto extends CreateOtherBillDto {
  id: string;
  invoice: string;
  lines: VoucherLineOutDto[];
  total: number;
  /** total less cash, never below zero. */
  due: number;
  entry: string;
  createdAt: string;
}
export const otherBillListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional(), from: dateSchema.optional(), to: dateSchema.optional() });
export type OtherBillListQuery = z.infer<typeof otherBillListQuerySchema>;

export const createCashTransferSchema = z
  .object({
    date: dateSchema,
    fromBranch: z.string().trim().min(1, 'From Branch is required').max(80),
    toBranch: z.string().trim().min(1, 'To Branch is required').max(80),
    amount: priceSchema.refine((n) => n > 0, 'Transfer Amount must be more than zero'),
  })
  .refine((d) => d.fromBranch !== d.toBranch, { path: ['toBranch'], message: 'From Branch and To Branch must be different' });
export type CreateCashTransferDto = z.infer<typeof createCashTransferSchema>;
export interface CashTransferDto extends CreateCashTransferDto {
  id: string;
  invoice: string;
  entry: string;
  createdAt: string;
}
export const cashTransferListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type CashTransferListQuery = z.infer<typeof cashTransferListQuerySchema>;

export const createCashAdjustmentSchema = z
  .object({
    date: dateSchema,
    short: priceSchema.default(0),
    excess: priceSchema.default(0),
    employeeId: idSchema.nullable().default(null),
  })
  .refine((d) => d.short > 0 || d.excess > 0, { path: ['short'], message: 'Give a Cash Short Amount or a Cash Excess Amount' });
export type CreateCashAdjustmentDto = z.infer<typeof createCashAdjustmentSchema>;
export interface CashAdjustmentDto extends CreateCashAdjustmentDto {
  id: string;
  invoice: string;
  employeeName: string;
  branchId: string;
  branchName: string;
  createdAt: string;
}
export const cashAdjustmentListQuerySchema = paginationQuerySchema.extend({});
export type CashAdjustmentListQuery = z.infer<typeof cashAdjustmentListQuerySchema>;
