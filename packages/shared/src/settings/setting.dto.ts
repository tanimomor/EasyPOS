import { z } from 'zod';

const px = z.number().int().min(1).max(80);

/** How a printed label looks. Saved once for the shop and used by every print. */
export const labelDesignSchema = z.object({
  lines: z.object({ department: z.boolean(), branch: z.boolean(), name: z.boolean(), price: z.boolean(), footer: z.boolean() }),
  fontSize: z.object({ department: px, branch: px, name: px, price: px, code: px, footer: px }),
  branchName: z.string().trim().max(80),
});
export type LabelDesignDto = z.infer<typeof labelDesignSchema>;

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
