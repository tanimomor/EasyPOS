import type { Database } from '../../db/client';
import { DrizzleUserRepository } from './user.repository';
import { UserService } from './user.service';

export { UserService } from './user.service';

export const createUserService = (db: Database) => new UserService(new DrizzleUserRepository(db));
