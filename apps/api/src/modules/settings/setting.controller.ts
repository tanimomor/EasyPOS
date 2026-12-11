import type { CreateListOptionDto, LabelDesignDto, ProjectSettingsDto, UpdateBranchInfoDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { SettingService } from './setting.service';

export class SettingController {
  constructor(private readonly service: SettingService) {}

  listOptions: RequestHandler = async (req, res) => {
    res.json(await this.service.listOptions(req.tenantId!));
  };
  addOption: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.addOption(req.tenantId!, req.body as CreateListOptionDto));
  };
  getLabelDesign: RequestHandler = async (req, res) => {
    res.json(await this.service.getLabelDesign(req.tenantId!));
  };
  saveLabelDesign: RequestHandler = async (req, res) => {
    res.json(await this.service.saveLabelDesign(req.tenantId!, req.body as LabelDesignDto));
  };
  getBranchInfo: RequestHandler = async (req, res) => {
    res.json(await this.service.getBranchInfo(req.tenantId!));
  };
  saveBranchInfo: RequestHandler = async (req, res) => {
    res.json(await this.service.saveBranchInfo(req.tenantId!, req.body as UpdateBranchInfoDto));
  };
  getProjectSettings: RequestHandler = async (req, res) => {
    res.json(await this.service.getProjectSettings(req.tenantId!));
  };
  saveProjectSettings: RequestHandler = async (req, res) => {
    res.json(await this.service.saveProjectSettings(req.tenantId!, req.body as ProjectSettingsDto));
  };
}
