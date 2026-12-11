import type { ChangePasswordDto, LoginDto, RefreshDto, RegisterShopDto, SetLoginIdDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { AuthService } from './auth.service';

/** HTTP only: the body is already checked, so read it, call the service, send the answer. */
export class AuthController {
  constructor(private readonly service: AuthService) {}

  register: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.registerShop(req.body as RegisterShopDto));
  };

  login: RequestHandler = async (req, res) => {
    res.json(await this.service.login(req.body as LoginDto));
  };

  refresh: RequestHandler = async (req, res) => {
    res.json(await this.service.refresh(req.body as RefreshDto));
  };

  logout: RequestHandler = async (req, res) => {
    await this.service.logout(req.body as RefreshDto);
    res.status(204).end();
  };

  me: RequestHandler = async (req, res) => {
    res.json(await this.service.me(req.auth!));
  };

  changePassword: RequestHandler = async (req, res) => {
    const { currentPassword, newPassword } = req.body as ChangePasswordDto;
    await this.service.changePassword(req.auth!, currentPassword, newPassword);
    res.status(204).end();
  };

  setLoginId: RequestHandler = async (req, res) => {
    const { customLoginId, password } = req.body as SetLoginIdDto;
    res.json(await this.service.setLoginId(req.auth!, customLoginId, password));
  };

  removeLoginId: RequestHandler = async (req, res) => {
    res.json(await this.service.removeLoginId(req.auth!));
  };
}
