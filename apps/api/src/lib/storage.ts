import { del, put } from '@vercel/blob';
import { AppError } from './errors';

/** Where pictures are kept. The server's own disk is not used: a function has none that lasts. */
export interface PictureStorage {
  /** Saves the bytes under `path` and returns the public address. */
  save(path: string, bytes: Buffer, contentType: string): Promise<string>;
  remove(url: string): Promise<void>;
  /** True when the address is a picture this storage keeps inside `folder`. */
  holds(url: string, folder: string): boolean;
}

const HOST = '.public.blob.vercel-storage.com';

/**
 * Vercel Blob. The library finds its own credentials: on Vercel from the connected store (BLOB_STORE_ID), elsewhere
 * from BLOB_READ_WRITE_TOKEN. With neither, only uploading fails, and says why.
 */
export function createBlobStorage(configured: boolean): PictureStorage {
  return {
    async save(path, bytes, contentType) {
      if (!configured) throw new AppError(503, 'storage_not_set_up', 'Picture storage is not set up on this server');
      const blob = await put(path, bytes, { access: 'public', contentType, addRandomSuffix: true });
      return blob.url;
    },
    async remove(url) {
      if (configured) await del(url);
    },
    holds(url, folder) {
      try {
        const u = new URL(url);
        return u.protocol === 'https:' && u.hostname.endsWith(HOST) && u.pathname.startsWith(`/${folder}/`) && !u.search && !u.hash;
      } catch {
        return false;
      }
    },
  };
}

/** Each shop's pictures are in its own folder. */
export const shopFolder = (tenantId: string) => `shops/${tenantId}`;
