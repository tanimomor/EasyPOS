/** The longest side a picture is kept at: plenty for a screen or a label, and small to store and load. */
const MAX_SIDE = 800;

/**
 * Makes a picture smaller before it is sent, because a phone photo is several megabytes.
 * Where the browser cannot do it, or it would not help, the file is sent as it is.
 */
export async function shrinkImage(file: File): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const small = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
    return small && small.size < file.size ? small : file;
  } catch {
    return file;
  }
}
