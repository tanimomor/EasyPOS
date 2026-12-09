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
