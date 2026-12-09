import type { Database } from '../../db/client';
import type { Clock } from '../../lib/clock';
import type { UserService } from '../users';
import { DrizzleBankAccountRepository } from './bank-account.repository';
import { DrizzleBankEntryRepository } from './bank-entry.repository';
import { BankAccountController, BankEntryController } from './bank.controller';
import { BankService } from './bank.service';

export { bankAccountRoutes, bankEntryRoutes } from './bank.routes';
export { BankService } from './bank.service';

export const createBankService = (deps: { db: Database; users: UserService; clock: Clock }) =>
  new BankService({ ...deps, accounts: new DrizzleBankAccountRepository(deps.db), entries: new DrizzleBankEntryRepository(deps.db) });

export const createBankAccountController = (service: BankService) => new BankAccountController(service);
export const createBankEntryControllers = (service: BankService) => ({
  receives: new BankEntryController(service, 'receive'),
  payments: new BankEntryController(service, 'payment'),
  charges: new BankEntryController(service, 'charge'),
});
