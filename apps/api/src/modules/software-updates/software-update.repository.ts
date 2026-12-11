import { desc } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { softwareUpdates } from './software-update.schema';

export type SoftwareUpdateRow = typeof softwareUpdates.$inferSelect;

export interface SoftwareUpdateRepository {
  list(): Promise<SoftwareUpdateRow[]>;
}

/** Release notes are seeded by a migration, never written through the API: this repository only reads them. */
export class DrizzleSoftwareUpdateRepository implements SoftwareUpdateRepository {
  constructor(private readonly db: Database) {}

  async list() {
    return this.db.select().from(softwareUpdates).orderBy(desc(softwareUpdates.number));
  }
}
