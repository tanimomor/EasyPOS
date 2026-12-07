import type { LabelDesignDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { SettingService } from './setting.service';

export class SettingController {
  constructor(private readonly service: SettingService) {}

  getLabelDesign: RequestHandler = async (req, res) => {
    res.json(await this.service.getLabelDesign(req.tenantId!));
  };
  saveLabelDesign: RequestHandler = async (req, res) => {
    res.json(await this.service.saveLabelDesign(req.tenantId!, req.body as LabelDesignDto));
  };
}
