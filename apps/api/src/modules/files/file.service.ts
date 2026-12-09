import { IMAGE_TYPES, type ImageType, type UploadedImageDto } from '@easypos/shared';
import { randomUUID } from 'node:crypto';
import { BadRequestError } from '../../lib/errors';
import { shopFolder, type PictureStorage } from '../../lib/storage';

const EXTENSION: Record<ImageType, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** What the bytes really are, whatever the request says. */
function typeOf(b: Buffer): ImageType | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export class FileService {
  constructor(private readonly storage: PictureStorage) {}

  async saveImage(tenantId: string, bytes: unknown): Promise<UploadedImageDto> {
    const type = Buffer.isBuffer(bytes) ? typeOf(bytes) : null;
    if (!type || !IMAGE_TYPES.includes(type)) throw new BadRequestError('not_an_image', 'Choose a JPG, PNG or WEBP picture');
    return { url: await this.storage.save(`${shopFolder(tenantId)}/${randomUUID()}.${EXTENSION[type]}`, bytes as Buffer, type) };
  }
}
