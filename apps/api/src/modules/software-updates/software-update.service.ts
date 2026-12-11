import type { SoftwareUpdateDto, SoftwareUpdateSummaryDto } from '@easypos/shared';
import { NotFoundError } from '../../lib/errors';
import type { SettingService } from '../settings';
import { toSoftwareUpdateDto } from './software-update.mapper';
import type { SoftwareUpdateRepository } from './software-update.repository';

export interface SoftwareUpdateServiceDeps {
  repository: SoftwareUpdateRepository;
  settings: SettingService;
}

const READ_KEY = 'software-update-reads';

interface ReadState {
  numbers: number[];
}

export class SoftwareUpdateService {
  constructor(private readonly deps: SoftwareUpdateServiceDeps) {}

  private async readSet(tenantId: string): Promise<Set<number>> {
    const saved = (await this.deps.settings.getRaw(tenantId, READ_KEY)) as ReadState | undefined;
    return new Set(Array.isArray(saved?.numbers) ? saved.numbers : []);
  }

  private async saveReadSet(tenantId: string, read: Set<number>): Promise<void> {
    await this.deps.settings.putRaw(tenantId, READ_KEY, { numbers: [...read] } satisfies ReadState);
  }

  async list(tenantId: string): Promise<SoftwareUpdateDto[]> {
    const [rows, read] = await Promise.all([this.deps.repository.list(), this.readSet(tenantId)]);
    return rows.map((row) => toSoftwareUpdateDto(row, read.has(row.number)));
  }

  async summary(tenantId: string): Promise<SoftwareUpdateSummaryDto> {
    const list = await this.list(tenantId);
    const read = list.filter((u) => u.read).length;
    return { total: list.length, read, unread: list.length - read };
  }

  async markRead(tenantId: string, id: string): Promise<void> {
    const rows = await this.deps.repository.list();
    const row = rows.find((r) => r.id === id);
    if (!row) throw new NotFoundError('Software update');
    const read = await this.readSet(tenantId);
    read.add(row.number);
    await this.saveReadSet(tenantId, read);
  }

  async markAllRead(tenantId: string): Promise<void> {
    const rows = await this.deps.repository.list();
    await this.saveReadSet(tenantId, new Set(rows.map((r) => r.number)));
  }
}
