import type { CreateTaskDto, Page, TaskDto, TaskListQuery, UpdateTaskDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { EmployeeService } from '../employees';
import type { UserService } from '../users';
import { toTaskDto } from './task.mapper';
import type { TaskRepository } from './task.repository';

export interface TaskServiceDeps {
  db: Database;
  repository: TaskRepository;
  employees: EmployeeService;
  users: UserService;
  clock: Clock;
}

export class TaskService {
  constructor(private readonly deps: TaskServiceDeps) {}

  private async nameOf(tenantId: string, assignedToId: string | null) {
    if (!assignedToId) return '';
    const employee = await this.deps.employees.getById(tenantId, assignedToId).catch(() => undefined);
    return employee?.name ?? '';
  }

  async list(tenantId: string, q: TaskListQuery): Promise<Page<TaskDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const today = shopDate(this.deps.clock.now());
    const names = await Promise.all(rows.map((r) => this.nameOf(tenantId, r.assignedToId)));
    return toPage(rows.map((r, i) => toTaskDto(r, today, names[i]!)), total, page, limit);
  }

  async create(tenantId: string, actorId: string, input: CreateTaskDto): Promise<TaskDto> {
    const { db, repository, users } = this.deps;
    const [name, actor] = await Promise.all([this.nameOf(tenantId, input.assignedToId), users.getById(tenantId, actorId)]);
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const row = await repository.create(tenantId, { ...input, seq, taskNo: `TASK-${String(seq).padStart(5, '0')}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toTaskDto(row, shopDate(this.deps.clock.now()), name);
    });
  }

  async update(tenantId: string, id: string, input: UpdateTaskDto): Promise<TaskDto> {
    const name = input.assignedToId !== undefined ? await this.nameOf(tenantId, input.assignedToId) : undefined;
    const row = await this.deps.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Task');
    return toTaskDto(row, shopDate(this.deps.clock.now()), name ?? (await this.nameOf(tenantId, row.assignedToId)));
  }
}
