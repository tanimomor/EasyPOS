import { labelDesignSchema, type CreateListOptionDto, type LabelDesignDto, type ListOptionDto } from '@easypos/shared';
import { ConflictError } from '../../lib/errors';
import type { TenantService } from '../tenants';
import type { ListOptionRow, SettingRepository } from './setting.repository';

const toListOptionDto = (r: ListOptionRow): ListOptionDto => ({ id: r.id, kind: r.kind, name: r.name, parent: r.parent });

const LABEL_DESIGN = 'label-design';

export class SettingService {
  constructor(
    private readonly repository: SettingRepository,
    private readonly tenants: TenantService,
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
}
