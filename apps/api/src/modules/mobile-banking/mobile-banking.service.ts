import type {
  CreateMbEntryDto,
  CreateMbPersonDto,
  CreateMbServiceDto,
  MbEntryDto,
  MbEntryListQuery,
  MbPersonDto,
  MbServiceDto,
  MbSettingsDto,
  Page,
  UpdateMbServiceDto,
} from '@easypos/shared';
import { mbSettingsSchema } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { SettingService } from '../settings';
import type { UserService } from '../users';
import { toMbEntryDto, toMbPersonDto, toMbServiceDto } from './mobile-banking.mapper';
import type { MbEntryRepository } from './mb-entry.repository';
import type { MbPersonRepository } from './mb-person.repository';
import type { MbServiceRepository } from './mb-service.repository';

export interface MobileBankingServiceDeps {
  db: Database;
  services: MbServiceRepository;
  entries: MbEntryRepository;
  people: MbPersonRepository;
  settings: SettingService;
  users: UserService;
  clock: Clock;
}

const MB_SETTINGS_KEY = 'mb-settings';

const RECEIVABLE_TYPES = new Set(['Cash In', 'Send Money', 'B2B Sell', 'Load/Card Sell', 'Due Collect']);

/** What one entry does to the service's e-money and to the hand cash. */
function effectOf(type: string, amount: number): { service: number; cash: number } {
  switch (type) {
    case 'Cash In':
    case 'Send Money':
    case 'B2B Sell':
    case 'Load/Card Sell':
      return { service: -amount, cash: amount };
    case 'Cash Out':
    case 'B2B Buy':
    case 'Load/Card Buy':
      return { service: amount, cash: -amount };
    case 'Due Collect':
      return { service: 0, cash: amount };
    case 'Due Pay':
      return { service: 0, cash: -amount };
    default:
      return { service: amount, cash: 0 };
  }
}

export class MobileBankingService {
  constructor(private readonly deps: MobileBankingServiceDeps) {}

  // ---- services ----
  async listServices(tenantId: string): Promise<MbServiceDto[]> {
    return (await this.deps.services.list(tenantId)).map(toMbServiceDto);
  }

  async createService(tenantId: string, input: CreateMbServiceDto): Promise<MbServiceDto> {
    const row = await this.deps.services.create(tenantId, input);
    return toMbServiceDto(row);
  }

  async updateService(tenantId: string, id: string, input: UpdateMbServiceDto): Promise<MbServiceDto> {
    const row = await this.deps.services.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Service');
    return toMbServiceDto(row);
  }

  // ---- entries ----
  async listEntries(tenantId: string, q: MbEntryListQuery): Promise<Page<MbEntryDto>> {
    const { entries } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await entries.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toMbEntryDto), total, page, limit);
  }

  /** Works out the cash and service effect from the type (except a Balance Adjust, which is trusted); keeps the due book in step, in one transaction. */
  async createEntry(tenantId: string, actorId: string, input: CreateMbEntryDto): Promise<MbEntryDto> {
    const { db, services, entries, people, users } = this.deps;
    const service = input.serviceId ? await services.findById(tenantId, input.serviceId) : undefined;
    if (input.serviceId && !service) throw new NotFoundError('Service');
    const fx = input.type === 'Balance Adjust' ? { cash: input.cash, service: input.serviceDelta } : effectOf(input.type, input.amount);
    const cash = input.due ? 0 : fx.cash;
    const dueAmount = input.due ? input.amount : 0;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await entries.nextSeq(tenantId, tx);
      const row = await entries.create(
        tenantId,
        {
          seq, invoice: `MB-${input.at.slice(0, 10).replace(/-/g, '')}.${seq}`, at: input.at, type: input.type, serviceId: input.serviceId, service: service?.name ?? input.service,
          party: input.party, amount: input.amount, profit: input.profit, cash, serviceDelta: fx.service, due: dueAmount, refNo: input.refNo, note: input.note, entryBy: actor?.name ?? 'Unknown',
        },
        tx,
      );
      if (dueAmount > 0 && input.party) {
        const kind = RECEIVABLE_TYPES.has(input.type) ? 'Receivable' : 'Payable';
        const there = await people.findByName(tenantId, input.party, kind, tx);
        if (there) await people.addToAmount(tenantId, there.id, dueAmount, input.at, tx);
        else await people.create(tenantId, { name: input.party, mobile: input.partyMobile, kind, amount: dueAmount, lastEntry: input.at, active: true }, tx);
      }
      return toMbEntryDto(row);
    });
  }

  async removeEntry(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.entries.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Entry');
  }

  // ---- due book ----
  async listPeople(tenantId: string, page: number, limit: number): Promise<Page<MbPersonDto>> {
    const { rows, total } = await this.deps.people.list(tenantId, limit, offsetOf(page, limit));
    return toPage(rows.map(toMbPersonDto), total, page, limit);
  }

  async createPerson(tenantId: string, input: CreateMbPersonDto): Promise<MbPersonDto> {
    const row = await this.deps.people.create(tenantId, { ...input, lastEntry: '' });
    return toMbPersonDto(row);
  }

  async removePerson(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.people.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Person');
  }

  // ---- settings (opening hand cash), kept under the shop's generic settings ----
  async getSettings(tenantId: string): Promise<MbSettingsDto> {
    const saved = mbSettingsSchema.safeParse(await this.deps.settings.getRaw(tenantId, MB_SETTINGS_KEY));
    return saved.success ? saved.data : { handCashOpening: 0, handCashDate: '' };
  }

  async saveSettings(tenantId: string, input: MbSettingsDto): Promise<MbSettingsDto> {
    await this.deps.settings.putRaw(tenantId, MB_SETTINGS_KEY, input);
    return input;
  }
}
