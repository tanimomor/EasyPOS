import { z } from 'zod';

const px = z.number().int().min(1).max(80);

/** How a printed label looks. Saved once for the shop and used by every print. */
export const labelDesignSchema = z.object({
  lines: z.object({ department: z.boolean(), branch: z.boolean(), name: z.boolean(), price: z.boolean(), footer: z.boolean() }),
  fontSize: z.object({ department: px, branch: px, name: px, price: px, code: px, footer: px }),
  branchName: z.string().trim().max(80),
});
export type LabelDesignDto = z.infer<typeof labelDesignSchema>;
