import type { CardListQuery, ClientListQuery, CreateClientDto, CreateMembershipCardDto, RoadInputDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { ClientService } from './client.service';

export class ClientController {
  constructor(private readonly service: ClientService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as ClientListQuery));
  };
  getById: RequestHandler = async (req, res) => {
    res.json(await this.service.getById(req.tenantId!, (res.locals.params as { id: string }).id));
  };
  nextCode: RequestHandler = async (req, res) => {
    res.json(await this.service.nextCode(req.tenantId!));
  };
  stats: RequestHandler = async (req, res) => {
    res.json(await this.service.stats(req.tenantId!));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateClientDto));
  };

  listRoads: RequestHandler = async (req, res) => {
    res.json(await this.service.listRoads(req.tenantId!));
  };
  createRoad: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.createRoad(req.tenantId!, (req.body as RoadInputDto).name));
  };
  renameRoad: RequestHandler = async (req, res) => {
    res.json(await this.service.renameRoad(req.tenantId!, (res.locals.params as { id: string }).id, (req.body as RoadInputDto).name));
  };
  removeRoad: RequestHandler = async (req, res) => {
    await this.service.removeRoad(req.tenantId!, (res.locals.params as { id: string }).id);
    res.status(204).end();
  };

  listCards: RequestHandler = async (req, res) => {
    res.json(await this.service.listCards(req.tenantId!, res.locals.query as CardListQuery));
  };
  nextCardNo: RequestHandler = async (req, res) => {
    res.json(await this.service.nextCardNo(req.tenantId!));
  };
  createCard: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.createCard(req.tenantId!, req.auth!.userId, req.body as CreateMembershipCardDto));
  };
}
