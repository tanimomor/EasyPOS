import type { ChangeCodeDto, CreateProductDto, ProductListQuery, SearchPageQuery, UpdateProductDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { ProductService } from './product.service';

const id = (res: Parameters<RequestHandler>[1]) => (res.locals.params as { id: string }).id;

export class ProductController {
  constructor(private readonly service: ProductService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as ProductListQuery));
  };
  byCode: RequestHandler = async (req, res) => {
    res.json(await this.service.getByCode(req.tenantId!, (res.locals.params as { code: string }).code));
  };
  nextCode: RequestHandler = async (req, res) => {
    res.json({ code: await this.service.nextCode(req.tenantId!) });
  };
  stats: RequestHandler = async (req, res) => {
    res.json(await this.service.stats(req.tenantId!));
  };
  get: RequestHandler = async (req, res) => {
    res.json(await this.service.getById(req.tenantId!, id(res)));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateProductDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, id(res), req.body as UpdateProductDto));
  };
  changeCode: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.changeCode(req.tenantId!, req.auth!.userId, id(res), req.body as ChangeCodeDto));
  };
  listChanges: RequestHandler = async (req, res) => {
    res.json(await this.service.listChanges(req.tenantId!, res.locals.query as SearchPageQuery));
  };
}
