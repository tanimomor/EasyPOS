import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '@easypos/shared';
import express, { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import type { FileController } from './file.controller';

export function fileRoutes({ controller, authenticate }: { controller: FileController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  // The picture is the whole request body. Pictures belong to items, so whoever may change items may upload.
  router.post('/images', authorize('product.write'), express.raw({ type: [...IMAGE_TYPES], limit: MAX_IMAGE_BYTES }), controller.uploadImage);
  return router;
}
