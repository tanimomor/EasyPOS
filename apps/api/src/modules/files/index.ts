import type { PictureStorage } from '../../lib/storage';
import { FileController } from './file.controller';
import { FileService } from './file.service';

export { fileRoutes } from './file.routes';

export const createFileController = (storage: PictureStorage) => new FileController(new FileService(storage));
