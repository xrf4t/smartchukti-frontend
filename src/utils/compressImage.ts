/**
 * Client-side image compression using native browser Canvas API (zero external dependencies).
 * Resizes images larger than 1600px and re-encodes large JPG/PNG uploads before sending.
 * PDF files are returned untouched.
 */

const MAX_DIMENSION = 1600;
const COMPRESS_THRESHOLD_BYTES = 400 * 1024; // 400 KB

export async function compressImageIfNeeded(file: File): Promise<File> {
  if (
    (file.type !== 'image/jpeg' && file.type !== 'image/png') ||
    file.size <= COMPRESS_THRESHOLD_BYTES
  ) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    let { width, height } = img;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.8),
    );
    if (!blob || blob.size >= file.size) return file;

    const newName = file.name.replace(/\.(png|jpe?g)$/i, '.jpg');
    return new File([blob], newName, { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    return file;
  }
}
