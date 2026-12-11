import type { CreateNoteDto, NoteDto, NoteListQuery, Page, UpdateNoteDto } from '@easypos/shared';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import { toNoteDto } from './note.mapper';
import type { NoteRepository } from './note.repository';

export interface NoteServiceDeps {
  repository: NoteRepository;
}

export class NoteService {
  constructor(private readonly deps: NoteServiceDeps) {}

  async list(tenantId: string, q: NoteListQuery): Promise<Page<NoteDto>> {
    const { rows, total } = await this.deps.repository.list(tenantId, { limit: q.limit, offset: offsetOf(q.page, q.limit) });
    return toPage(rows.map(toNoteDto), total, q.page, q.limit);
  }

  async create(tenantId: string, input: CreateNoteDto): Promise<NoteDto> {
    const row = await this.deps.repository.create(tenantId, input);
    return toNoteDto(row);
  }

  async update(tenantId: string, id: string, input: UpdateNoteDto): Promise<NoteDto> {
    const row = await this.deps.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Note');
    return toNoteDto(row);
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.repository.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Note');
  }
}
