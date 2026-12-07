import type { PurchaseKind } from '@easypos/shared';
import type { Database } from '../../db/client';
import { DrizzleDocumentRepository, type DocumentRepository } from '../../db/document-repository';
import { purchaseLines, purchases } from './purchase.schema';

export type PurchaseRepository = DocumentRepository<PurchaseKind>;

export class DrizzlePurchaseRepository extends DrizzleDocumentRepository<PurchaseKind> implements PurchaseRepository {
  constructor(db: Database) {
    super(db, purchases, purchaseLines);
  }
}
