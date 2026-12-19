import imageCompression from 'browser-image-compression';

/**
 * Compresses an image file using a web worker while preserving EXIF orientation.
 * - General images: max 1280px, ~0.8 quality, target < 300KB
 * - Profile photos: max 512px, ~0.82 quality, target < 150KB
 */
export async function compressImage(file, { isProfile = false } = {}) {
  if (!file) return null;

  const options = isProfile
    ? {
        maxSizeMB: 0.145,
        maxWidthOrHeight: 512,
        useWebWorker: true,
        fileType: 'image/webp',
        initialQuality: 0.82,
        preserveExif: false,
      }
    : {
        maxSizeMB: 0.29,
        maxWidthOrHeight: 1280,
        useWebWorker: true,
        fileType: 'image/webp',
        initialQuality: 0.8,
        preserveExif: false,
      };

  try {
    const compressed = await imageCompression(file, options);
    const ext = compressed.type === 'image/webp' ? 'webp' : 'jpg';
    const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
    return new File([compressed], `${baseName}.${ext}`, { type: compressed.type || 'image/webp' });
  } catch {
    // Fallback to JPEG if browser lacks WebP canvas encoding
    const fallback = await imageCompression(file, {
      ...options,
      fileType: 'image/jpeg',
    });
    const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
    return new File([fallback], `${baseName}.jpg`, { type: 'image/jpeg' });
  }
}

/**
 * Crops an image URL/file onto a 512x512 square canvas using react-easy-crop pixel coords.
 */
export async function getCroppedImageFile(imageSrc, cropPixels, outputSize = 512) {
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');

  ctx.drawImage(
    image,
    cropPixels.x,
    cropPixels.y,
    cropPixels.width,
    cropPixels.height,
    0,
    0,
    outputSize,
    outputSize
  );

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob) throw new Error('Could not crop image.');
  return new File([blob], `profile-${Date.now()}.jpg`, { type: 'image/jpeg' });
}
