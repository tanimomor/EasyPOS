import type { CreateNoteDto, NoteDto, Page } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';

export type Note = Omit<NoteDto, 'createdAt' | 'updatedAt'>;

export const notes = createApiCollection<Note>('notes', {
  list: async (page, limit) => http.get<Page<NoteDto>>('/notes', { page, limit }),
  create: async (row) => http.post<NoteDto>('/notes', row as CreateNoteDto),
  update: async (id, patch) => http.patch<NoteDto>(`/notes/${id}`, patch),
  remove: async (id) => http.delete(`/notes/${id}`),
});
