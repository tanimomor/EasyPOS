import { z } from 'zod';

/** An id made by the database. */
export const idSchema = z.uuid();
export type Id = z.infer<typeof idSchema>;
