import type { RegisterShopDto } from '@easypos/shared';
import { sql } from 'drizzle-orm';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import { loadConfig } from '../src/config/env';
import { createDatabase } from '../src/db/client';
import { systemClock } from '../src/lib/clock';
import { createLogger } from '../src/lib/logger';
import { createBlobStorage, type PictureStorage } from '../src/lib/storage';

/** Keeps pictures in memory, with addresses shaped like the real ones. */
export function fakeStorage() {
  const saved: string[] = [];
  const removed: string[] = [];
  const storage: PictureStorage = {
    save: async (path) => {
      const url = `https://test.public.blob.vercel-storage.com/${path}`;
      saved.push(url);
      return url;
    },
    remove: async (url) => void removed.push(url),
    holds: createBlobStorage(false).holds,
  };
  return { storage, saved, removed };
}

/** A real app on the real test database. Call `close()` when the file is done. */
export function startTestApp() {
  const config = loadConfig(process.env);
  const { db, pool } = createDatabase(config.DATABASE_URL, 3);
  const pictures = fakeStorage();
  const app = createApp({ config, db, logger: createLogger('silent'), clock: systemClock, storage: pictures.storage });
  return {
    app,
    db,
    config,
    pictures,
    close: () => pool.end(),
    /** Empties every table, so each test starts from nothing. */
    reset: async () => {
      await db.execute(
        sql`TRUNCATE TABLE client_money, employees, sale_lines, sales, purchase_lines, purchases, client_entries, membership_cards, clients, roads, stock_movements, item_transfers, discounts, imeis, barcode_changes, products, item_groups, settings, list_options, refresh_tokens, users, tenants RESTART IDENTITY CASCADE`,
      );
    },
  };
}

export const validShop = (overrides: Partial<RegisterShopDto> = {}): RegisterShopDto => ({
  shopName: 'Rahim Electronics',
  shopCode: 'rahim-store',
  ownerName: 'Rahim',
  email: 'rahim@example.com',
  password: 'a-long-test-password',
  ...overrides,
});

export const registerShop = (app: Express, overrides: Partial<RegisterShopDto> = {}) =>
  request(app).post('/api/auth/register').send(validShop(overrides));
