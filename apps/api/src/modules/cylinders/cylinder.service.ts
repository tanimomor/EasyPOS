import type { CreateCylinderTestDto, CylinderSetupDto, CylinderTestDto, CylinderTestListQuery, Page } from '@easypos/shared';
import { cylinderSetupSchema } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { SettingService } from '../settings';
import type { UserService } from '../users';
import { toCylinderTestDto } from './cylinder.mapper';
import type { CylinderTestRepository } from './cylinder.repository';

export interface CylinderServiceDeps {
  db: Database;
  repository: CylinderTestRepository;
  settings: SettingService;
  users: UserService;
}

const SETUP_KEY = 'cylinder-setup';
const DAY = 86400000;
const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

export class CylinderService {
  constructor(private readonly deps: CylinderServiceDeps) {}

  async getSetup(tenantId: string): Promise<CylinderSetupDto | null> {
    const saved = cylinderSetupSchema.safeParse(await this.deps.settings.getRaw(tenantId, SETUP_KEY));
    return saved.success ? saved.data : null;
  }

  async saveSetup(tenantId: string, input: CylinderSetupDto): Promise<CylinderSetupDto> {
    await this.deps.settings.putRaw(tenantId, SETUP_KEY, input);
    return input;
  }

  async listTests(tenantId: string, q: CylinderTestListQuery): Promise<Page<CylinderTestDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toCylinderTestDto), total, page, limit);
  }

  /** The certificate number, the expansion math and the next test date are all worked out here, never trusted from the screen. */
  async createTest(tenantId: string, actorId: string, input: CreateCylinderTestDto): Promise<CylinderTestDto> {
    const { db, repository, users } = this.deps;
    const setup = await this.getSetup(tenantId);
    const elastic = input.totalExp !== null && input.permExp !== null ? Math.max(0, input.totalExp - input.permExp) : null;
    const percent = elastic !== null && input.totalExp && input.totalExp > 0 ? Math.round((elastic / input.totalExp) * 1000) : null;
    const result = percent === null || percent <= input.peLimit * 10 ? 'PASS' : 'FAIL';
    const next = addDays(input.date, Math.round(30.4 * (setup?.retestMonths ?? 24)));
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const cert = `${setup?.prefix ?? 'SRC-'}${String(seq).padStart(setup?.padding ?? 8, '0')}`;
      const row = await repository.create(
        tenantId,
        {
          seq, cert, refNo: input.refNo, date: input.date, serial: input.serial, owner: input.owner, ownerPhone: input.ownerPhone, cylinderNo: input.cylinderNo, size: input.size, vehicleNo: input.vehicleNo,
          pressure: input.pressure, seconds: input.seconds, peLimit: input.peLimit, actual: input.actual, totalExp: input.totalExp, permExp: input.permExp, elastic, percent, result, next,
          steam: input.steam, remark: input.remark, testedBy: input.testedBy, approvedBy: input.approvedBy, scan: input.scan, entryBy: actor?.name ?? 'Unknown',
        },
        tx,
      );
      return toCylinderTestDto(row);
    });
  }

  async removeTest(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.repository.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Cylinder test');
  }
}
