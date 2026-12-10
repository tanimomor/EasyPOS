import type { Database } from '../../db/client';
import { TargetController } from './target.controller';
import { DrizzleTargetRepository } from './target.repository';
import { TargetService } from './target.service';

export { targetRoutes } from './target.routes';
export { TargetService } from './target.service';

export const createTargetService = (db: Database) => new TargetService(new DrizzleTargetRepository(db));
export const createTargetController = (service: TargetService) => new TargetController(service);
