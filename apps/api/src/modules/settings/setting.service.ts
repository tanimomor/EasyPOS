import { labelDesignSchema, type LabelDesignDto } from '@easypos/shared';
import type { TenantService } from '../tenants';
import type { SettingRepository } from './setting.repository';

const LABEL_DESIGN = 'label-design';

export class SettingService {
  constructor(
    private readonly repository: SettingRepository,
    private readonly tenants: TenantService,
  ) {}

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
