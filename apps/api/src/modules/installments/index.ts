import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import { InstallmentController } from './installment.controller';
import { DrizzleInstallmentRepository } from './installment.repository';
import { InstallmentService } from './installment.service';

export { installmentRoutes } from './installment.routes';
export { InstallmentService } from './installment.service';

export const createInstallmentService = (deps: { db: Database; clock: Clock }) => new InstallmentService({ ...deps, repository: new DrizzleInstallmentRepository(deps.db) });
export const createInstallmentController = (service: InstallmentService) => new InstallmentController(service);
