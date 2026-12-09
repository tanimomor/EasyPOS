/** Pictures: what may be uploaded, and how big. A function on Vercel takes at most 4.5 MB in one request. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export interface UploadedImageDto {
  url: string;
}
