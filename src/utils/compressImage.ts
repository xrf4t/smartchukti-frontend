/**
 * Client-side image compression using native browser Canvas API (zero external dependencies).
 * Resizes images larger than 1600px and re-encodes large JPG/PNG uploads before sending.
 * Preserves PNG transparency (keeps PNG if any pixel has alpha < 255).
 * PDF files are returned untouched.
 */

const MAX_DIMENSION = 1600;
const COMPRESS_THRESHOLD_BYTES = 400 * 1024; // 400 KB

function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  try {
    const data = ctx.getImageData(0, 0, width, height).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) return true;
    }
    return false;
  } catch {
    return true;
  }
}

export async function compressImageIfNeeded(file: File): Promise<File> {
  if (
    (file.type !== 'image/jpeg' && file.type !== 'image/png') ||
    file.size <= COMPRESS_THRESHOLD_BYTES
  ) {
    return file;
  }

  let objectUrl: string | null = null;
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl!;
    });

    let { width, height } = img;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const isPng = file.type === 'image/png';
    const keepPng = isPng && hasTransparency(ctx, width, height);
    const targetType = keepPng ? 'image/png' : 'image/jpeg';

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetType, keepPng ? undefined : 0.8),
    );
    if (!blob || blob.size >= file.size) return file;

    const newName = keepPng
      ? file.name
      : file.name.replace(/\.(png|jpe?g)$/i, '.jpg');
    return new File([blob], newName, { type: targetType, lastModified: Date.now() });
  } catch {
    return file;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
