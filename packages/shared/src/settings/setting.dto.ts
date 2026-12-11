import { z } from 'zod';

const px = z.number().int().min(1).max(80);

/** How a printed label looks. Saved once for the shop and used by every print. */
export const labelDesignSchema = z.object({
  lines: z.object({ department: z.boolean(), branch: z.boolean(), name: z.boolean(), price: z.boolean(), footer: z.boolean() }),
  fontSize: z.object({ department: px, branch: px, name: px, price: px, code: px, footer: px }),
  branchName: z.string().trim().max(80),
});
export type LabelDesignDto = z.infer<typeof labelDesignSchema>;

/** A branch's identity, printed on invoices and reports. The branch ID is made from the shop code and never changes. */
export const branchInfoSchema = z.object({
  name: z.string().trim().min(1, 'Branch Name is required').max(160),
  mobile: z.string().trim().max(15).regex(/^(\+?[0-9]{6,15})?$/, 'Mobile must be 6 to 15 digits').default(''),
  address: z.string().trim().max(300).default(''),
  /** The address of a logo already saved with `POST /files/images`. */
  logoUrl: z.string().trim().max(500).default(''),
});
export type UpdateBranchInfoDto = z.infer<typeof branchInfoSchema>;

export interface BranchInfoDto extends UpdateBranchInfoDto {
  branchId: string;
}

/** The branch's behaviour toggles and working hours, from the Project Settings screen's General tab. The other tabs are not built yet. */
export const projectSettingsSchema = z.object({
  dealerMode: z.boolean().default(false),
  lossSales: z.boolean().default(false),
  changeActiveStatus: z.boolean().default(true),
  requireMobileNumber: z.boolean().default(false),
  smsAfterSave: z.boolean().default(false),
  autoFocusItemField: z.boolean().default(false),
  billingPrice: z.boolean().default(true),
  mobileScanner: z.boolean().default(true),
  shareInvoicesAcrossUsers: z.boolean().default(true),
  manualStockManage: z.boolean().default(false),
  priceCalculation: z.boolean().default(true),
  govTax: z.boolean().default(false),
  salesReturnInSales: z.boolean().default(true),
  itemImageOnSalesEntry: z.boolean().default(true),
  itemQuantityAutoSumOff: z.boolean().default(false),
  expenseGroupShowInExpense: z.boolean().default(false),
  trackWorkOutsideWorkingHours: z.boolean().default(true),
  openingTime: z.string().trim().max(10).default('10:00 AM'),
  closingTime: z.string().trim().max(10).default('08:00 PM'),
});
export type ProjectSettingsDto = z.infer<typeof projectSettingsSchema>;

/** Drop-down lists a shop can add its own names to. */
export const LIST_KINDS = ['customer-category', 'district', 'thana', 'marketer', 'employee', 'color', 'size'] as const;
export type ListKind = (typeof LIST_KINDS)[number];

export const createListOptionSchema = z
  .object({
    kind: z.enum(LIST_KINDS),
    name: z.string().trim().min(1, 'Name is required').max(40),
    /** A thana: the district it is in. */
    parent: z.string().trim().max(40).default(''),
  })
  .refine((o) => (o.kind === 'thana') === !!o.parent, { path: ['parent'], message: 'A thana needs its district, and nothing else has one' });
export type CreateListOptionDto = z.infer<typeof createListOptionSchema>;

export interface ListOptionDto {
  id: string;
  kind: ListKind;
  name: string;
  parent: string;
}
