import type {
  AssetDisposalDto,
  AssetDisposalListQuery,
  AssetDto,
  AssetListQuery,
  AssetMaintenanceDto,
  AssetMaintenanceListQuery,
  CreateAssetDisposalDto,
  CreateAssetDto,
  CreateAssetMaintenanceDto,
  Page,
  UpdateAssetDto,
} from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import type { AssetDisposalRepository } from './asset-disposal.repository';
import type { AssetMaintenanceRepository } from './asset-maintenance.repository';
import { bookValueOf, toAssetDisposalDto, toAssetDto, toAssetMaintenanceDto } from './asset.mapper';
import type { AssetRepository } from './asset.repository';

export interface AssetServiceDeps {
  db: Database;
  assets: AssetRepository;
  maintenance: AssetMaintenanceRepository;
  disposals: AssetDisposalRepository;
  users: UserService;
  clock: Clock;
}

export class AssetService {
  constructor(private readonly deps: AssetServiceDeps) {}

  async list(tenantId: string, q: AssetListQuery): Promise<Page<AssetDto>> {
    const { page, limit, ...filter } = q;
    const today = shopDate(this.deps.clock.now());
    const { rows, total } = await this.deps.assets.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map((r) => toAssetDto(r, today)), total, page, limit);
  }

  async create(tenantId: string, actorId: string, input: CreateAssetDto): Promise<AssetDto> {
    const { db, assets, users, clock } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await assets.nextSeq(tenantId, tx);
      const row = await assets.create(tenantId, { ...input, seq, code: `AST-${String(seq).padStart(4, '0')}`, invoice: `ASP-${date.slice(0, 7).replace('-', '')}.${seq}.1`, status: 'Active', entryBy: actor?.name ?? 'Unknown' }, tx);
      return toAssetDto(row, date);
    });
  }

  async update(tenantId: string, id: string, input: UpdateAssetDto): Promise<AssetDto> {
    const row = await this.deps.assets.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Asset');
    return toAssetDto(row, shopDate(this.deps.clock.now()));
  }

  async listMaintenance(tenantId: string, q: AssetMaintenanceListQuery): Promise<Page<AssetMaintenanceDto>> {
    const { assets, maintenance } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await maintenance.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const items = await Promise.all(
      rows.map(async (r) => {
        const asset = await assets.findById(tenantId, r.assetId);
        return toAssetMaintenanceDto(r, asset?.code ?? '', asset?.name ?? '');
      }),
    );
    return toPage(items, total, page, limit);
  }

  async createMaintenance(tenantId: string, actorId: string, input: CreateAssetMaintenanceDto): Promise<AssetMaintenanceDto> {
    const { db, assets, maintenance, users, clock } = this.deps;
    const asset = await assets.findById(tenantId, input.assetId);
    if (!asset) throw new NotFoundError('Asset');
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await maintenance.nextSeq(tenantId, tx);
      const row = await maintenance.create(tenantId, { date: input.date, assetId: asset.id, vendor: input.vendor, work: input.work, payMode: input.payMode, amount: input.amount, remarks: input.remarks, seq, invoice: `AM-${date.slice(0, 7).replace('-', '')}.${seq}.1`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toAssetMaintenanceDto(row, asset.code, asset.name);
    });
  }

  async removeMaintenance(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.maintenance.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Maintenance entry');
  }

  async listDisposals(tenantId: string, q: AssetDisposalListQuery): Promise<Page<AssetDisposalDto>> {
    const { assets, disposals } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await disposals.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const items = await Promise.all(
      rows.map(async (r) => {
        const asset = await assets.findById(tenantId, r.assetId);
        return toAssetDisposalDto(r, asset?.code ?? '', asset?.name ?? '');
      }),
    );
    return toPage(items, total, page, limit);
  }

  /** Sells, scraps or writes off an asset: the book value is read on the server, and the asset turns inactive in the same transaction. */
  async createDisposal(tenantId: string, actorId: string, input: CreateAssetDisposalDto): Promise<AssetDisposalDto> {
    const { db, assets, disposals, users, clock } = this.deps;
    const asset = await assets.findById(tenantId, input.assetId);
    if (!asset) throw new NotFoundError('Asset');
    if (asset.status !== 'Active') throw new ConflictError('already_disposed', `${asset.name} was already ${asset.status.toLowerCase()}`);
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    const bookValue = bookValueOf(asset, input.date);
    const gain = input.amount - bookValue;
    return withTransaction(db, async (tx) => {
      const seq = await disposals.nextSeq(tenantId, tx);
      const row = await disposals.create(
        tenantId,
        { date: input.date, assetId: asset.id, type: input.type, buyer: input.buyer, receiveMode: input.receiveMode, bookValue, amount: input.amount, gain, remarks: input.remarks, seq, invoice: `AD-${date.slice(0, 7).replace('-', '')}.${seq}.1`, entryBy: actor?.name ?? 'Unknown' },
        tx,
      );
      await assets.setStatus(tenantId, asset.id, input.type, tx);
      return toAssetDisposalDto(row, asset.code, asset.name);
    });
  }
}
