import type { RequestHandler } from 'express';
import type { FileService } from './file.service';

export class FileController {
  constructor(private readonly service: FileService) {}

  uploadImage: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.saveImage(req.tenantId!, req.body));
  };
}
