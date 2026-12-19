import { resolveAssetUrl } from '../services/api';

/**
 * Normalizes legacy plain string URLs and new media metadata objects ({ url, publicId, ... }).
 */
export function getMediaUrl(item) {
  if (!item) return '';
  const raw = typeof item === 'string' ? item : item.url || item.secureUrl || '';
  return resolveAssetUrl(raw);
}

/**
 * Inserts Cloudinary transformation flags into Cloudinary delivery URLs.
 * Leaves local / non-Cloudinary URLs unchanged.
 */
export function optimizedUrl(url = '', { w, h, crop, gravity, attachment } = {}) {
  const resolved = getMediaUrl(url);
  if (!resolved || !resolved.includes('res.cloudinary.com')) {
    return resolved;
  }
  const parts = ['f_auto', 'q_auto'];
  if (attachment) parts.push('fl_attachment');
  if (w) parts.push(`w_${Math.round(w)}`);
  if (h) parts.push(`h_${Math.round(h)}`);
  if (crop) parts.push(`c_${crop}`);
  if (gravity) parts.push(`g_${gravity}`);
  const transform = parts.join(',');
  return resolved.replace('/upload/', `/upload/${transform}/`);
}

export function avatarUrl(item, size = 200) {
  return optimizedUrl(item, { w: size, h: size, crop: 'fill', gravity: 'face' });
}

export function downloadAttachmentUrl(item) {
  return optimizedUrl(item, { attachment: true });
}

export function formatBytes(bytes = 0) {
  const num = Number(bytes) || 0;
  if (num <= 0) return '';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}
