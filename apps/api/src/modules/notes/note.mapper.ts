import type { NoteDto } from '@easypos/shared';
import type { NoteRow } from './note.repository';

export const toNoteDto = (row: NoteRow): NoteDto => ({
  id: row.id,
  title: row.title,
  body: row.body,
  pinned: row.pinned,
  archived: row.archived,
  trashed: row.trashed,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});
