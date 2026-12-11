import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';

/** No defaults here: a change that leaves a field out must keep it, so only `createNoteSchema` adds them. */
const plain = {
  title: z.string().trim().min(1, 'Title is required').max(160),
  body: z.string().trim().max(4000),
  pinned: z.boolean(),
  archived: z.boolean(),
  trashed: z.boolean(),
};

export const createNoteSchema = z.object({
  title: plain.title,
  body: plain.body.default(''),
  pinned: plain.pinned.default(false),
  archived: plain.archived.default(false),
  trashed: plain.trashed.default(false),
});
export type CreateNoteDto = z.infer<typeof createNoteSchema>;

export const updateNoteSchema = z.object(plain).partial();
export type UpdateNoteDto = z.infer<typeof updateNoteSchema>;

export interface NoteDto {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  createdAt: string;
  updatedAt: string;
}

export const noteListQuerySchema = paginationQuerySchema;
export type NoteListQuery = z.infer<typeof noteListQuerySchema>;

export const noteIdParams = z.object({ id: idSchema });
