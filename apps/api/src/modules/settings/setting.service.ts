import {
  branchInfoSchema,
  labelDesignSchema,
  projectSettingsSchema,
  type BranchInfoDto,
  type CreateListOptionDto,
  type LabelDesignDto,
  type ListOptionDto,
  type ProjectSettingsDto,
  type UpdateBranchInfoDto,
} from '@easypos/shared';
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors';
import { shopFolder, type PictureStorage } from '../../lib/storage';
import type { TenantService } from '../tenants';
import type { ListOptionRow, SettingRepository } from './setting.repository';

const toListOptionDto = (r: ListOptionRow): ListOptionDto => ({ id: r.id, kind: r.kind, name: r.name, parent: r.parent });

const LABEL_DESIGN = 'label-design';
const BRANCH_INFO = 'branch-info';
const PROJECT_SETTINGS = 'project-settings';

export class SettingService {
  constructor(
    private readonly repository: SettingRepository,
    private readonly tenants: TenantService,
    private readonly storage: PictureStorage,
  ) {}

  async listOptions(tenantId: string): Promise<ListOptionDto[]> {
    return (await this.repository.listOptions(tenantId)).map(toListOptionDto);
  }

  async addOption(tenantId: string, input: CreateListOptionDto): Promise<ListOptionDto> {
    const row = await this.repository.addOption(tenantId, input);
    if (!row) throw new ConflictError('name_taken', `${input.name} already exists`);
    return toListOptionDto(row);
  }

  /** What was saved, or the starting design with the shop's name as the branch. */
  async getLabelDesign(tenantId: string): Promise<LabelDesignDto> {
    const saved = labelDesignSchema.safeParse(await this.repository.get(tenantId, LABEL_DESIGN));
    if (saved.success) return saved.data;
    const shop = await this.tenants.getById(tenantId);
    return {
      lines: { department: false, branch: true, name: true, price: true, footer: false },
      fontSize: { department: 6, branch: 12, name: 12, price: 10, code: 8, footer: 10 },
      branchName: shop?.name ?? '',
    };
  }

  async saveLabelDesign(tenantId: string, design: LabelDesignDto): Promise<LabelDesignDto> {
    await this.repository.put(tenantId, LABEL_DESIGN, design);
    return design;
  }

  /** The branch ID is made from the shop code, not stored, so it never changes even before anything is saved. */
  async getBranchInfo(tenantId: string): Promise<BranchInfoDto> {
    const shop = await this.tenants.getById(tenantId);
    if (!shop) throw new NotFoundError('Shop');
    const saved = branchInfoSchema.safeParse(await this.repository.get(tenantId, BRANCH_INFO));
    const info = saved.success ? saved.data : { name: shop.name, mobile: '', address: '', logoUrl: '' };
    return { branchId: `SH-${shop.code.toUpperCase()}`, ...info };
  }

  async saveBranchInfo(tenantId: string, input: UpdateBranchInfoDto): Promise<BranchInfoDto> {
    if (input.logoUrl && !this.storage.holds(input.logoUrl, shopFolder(tenantId))) throw new BadRequestError('invalid_image', 'This logo was not uploaded by your shop');
    const before = await this.getBranchInfo(tenantId);
    await this.repository.put(tenantId, BRANCH_INFO, input);
    if (before.logoUrl && before.logoUrl !== input.logoUrl) await this.storage.remove(before.logoUrl).catch(() => undefined);
    return this.getBranchInfo(tenantId);
  }

  /** The branch's behaviour toggles and working hours. What was saved, or the defaults if nothing was. */
  async getProjectSettings(tenantId: string): Promise<ProjectSettingsDto> {
    return projectSettingsSchema.parse((await this.repository.get(tenantId, PROJECT_SETTINGS)) ?? {});
  }

  async saveProjectSettings(tenantId: string, input: ProjectSettingsDto): Promise<ProjectSettingsDto> {
    await this.repository.put(tenantId, PROJECT_SETTINGS, input);
    return input;
  }

  /** For another module that keeps one small saved setting of its own, under its own key. */
  getRaw(tenantId: string, key: string): Promise<unknown> {
    return this.repository.get(tenantId, key);
  }

  async putRaw(tenantId: string, key: string, value: unknown): Promise<void> {
    await this.repository.put(tenantId, key, value);
  }
}
