import { sql } from 'drizzle-orm';
import type { Database } from './client';

/** True if the database answers. Used by /health. */
export async function isDatabaseUp(db: Database): Promise<boolean> {
  try {
    await db.execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
}
