import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { verifyFileSignature } from '../utils/fileSignature.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

const MIME_EXT_MAP = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'audio/webm': '.webm',
  'audio/ogg': '.ogg',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/wav': '.wav',
  'application/pdf': '.pdf',
};

export const FOLDER_MAP = {
  profile: `${env.cloudinary.folder}/students/profile`,
  avatars: `${env.cloudinary.folder}/students/profile`,
  'doubts/images': `${env.cloudinary.folder}/doubts/images`,
  'doubts/audio': `${env.cloudinary.folder}/doubts/audio`,
  doubts: `${env.cloudinary.folder}/doubts/images`,
  notes: `${env.cloudinary.folder}/notes`,
  homework: `${env.cloudinary.folder}/homework`,
  notices: `${env.cloudinary.folder}/notices`,
  misc: `${env.cloudinary.folder}/misc`,
};

export const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName &&
    env.cloudinary.apiKey &&
    env.cloudinary.apiSecret &&
    !env.cloudinary.cloudName.includes('your_cloud_name')
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
} else {
  console.warn(
    '[Storage] Cloudinary env vars not configured — falling back to local disk storage (/server/uploads). Configure CLOUDINARY_* in server/.env for production.'
  );
}

/**
 * Inserts Cloudinary transformation flags into a Cloudinary delivery URL.
 */
export function optimizedUrl(url = '', { w, h, crop, gravity, attachment } = {}) {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) {
    return url;
  }
  const parts = ['f_auto', 'q_auto'];
  if (attachment) parts.push('fl_attachment');
  if (w) parts.push(`w_${Math.round(w)}`);
  if (h) parts.push(`h_${Math.round(h)}`);
  if (crop) parts.push(`c_${crop}`);
  if (gravity) parts.push(`g_${gravity}`);
  const transform = parts.join(',');
  return url.replace('/upload/', `/upload/${transform}/`);
}

/**
 * Validates that a client-supplied photo URL actually belongs to our storage provider and folder.
 */
export function isValidStudentPhotoUrl(url = '') {
  if (!url || typeof url !== 'string') return false;
  if (isCloudinaryConfigured) {
    const cloudPrefix = `https://res.cloudinary.com/${env.cloudinary.cloudName}/`;
    return url.startsWith(cloudPrefix) && url.includes(`${env.cloudinary.folder}/students/profile`);
  }
  // Local fallback validation
  return url.startsWith('/uploads/students/profile/') || url.startsWith('/uploads/avatars/');
}

function getFolderPath(key = 'misc') {
  return FOLDER_MAP[key] || `${env.cloudinary.folder}/misc`;
}

function inferResourceKind(mime = '') {
  const base = mime.split(';')[0].trim().toLowerCase();
  if (base.startsWith('image/')) return 'image';
  if (base.startsWith('audio/')) return 'audio';
  if (base === 'application/pdf') return 'pdf';
  return 'other';
}

function validateFileBuffer(file, category) {
  if (!file || !file.buffer) {
    throw new AppError('No file provided.', 400);
  }
  const baseMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();
  file.mimetype = baseMime;

  const kind = inferResourceKind(baseMime);
  if (kind === 'other') {
    throw new AppError(`Unsupported file type: ${baseMime || 'unknown'}`, 400);
  }

  // Size limits by category/type
  if ((category === 'profile' || category === 'avatars') && kind !== 'image') {
    throw new AppError('Profile photo must be a JPG, PNG, or WEBP image.', 400);
  }
  if ((category === 'profile' || category === 'avatars') && file.size > 2 * 1024 * 1024) {
    throw new AppError('Profile photo must be 2MB or smaller.', 400);
  }
  if (kind === 'image' && file.size > 5 * 1024 * 1024) {
    throw new AppError('Images must be 5MB or smaller.', 400);
  }
  if (kind === 'pdf' && file.size > 10 * 1024 * 1024) {
    throw new AppError('PDF files must be 10MB or smaller.', 400);
  }
  if (kind === 'audio' && file.size > 8 * 1024 * 1024) {
    throw new AppError('Audio recordings must be 8MB or smaller.', 400);
  }

  if (!verifyFileSignature(file.buffer, baseMime)) {
    throw new AppError('File signature does not match declared file type.', 400);
  }

  return { baseMime, kind };
}

/**
 * Cloudinary provider (uses upload_stream; nothing written to disk).
 */
const cloudinaryProvider = {
  async upload(file, category = 'misc') {
    const { kind } = validateFileBuffer(file, category);
    const folder = getFolderPath(category);
    const randomId = crypto.randomBytes(12).toString('hex');

    const isProfile = category === 'profile' || category === 'avatars';
    const options = {
      folder,
      public_id: randomId,
      overwrite: false,
      resource_type: kind === 'audio' ? 'video' : kind === 'pdf' ? 'raw' : 'image',
    };

    if (kind === 'image') {
      if (isProfile) {
        options.transformation = [
          { width: 512, height: 512, crop: 'fill', gravity: 'face', quality: 'auto:good', fetch_format: 'auto' },
        ];
      } else {
        options.transformation = [
          { width: 1600, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
        ];
      }
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(options, (error, res) => {
        if (error) return reject(error);
        resolve(res);
      });
      stream.end(file.buffer);
    });

    return {
      url: result.secure_url || result.url,
      secureUrl: result.secure_url || result.url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      bytes: result.bytes,
      format: result.format || '',
      width: result.width || null,
      height: result.height || null,
      name: file.originalname || randomId,
      mimeType: file.mimetype,
      size: result.bytes,
    };
  },

  async delete(publicId, resourceType = 'image') {
    if (!publicId || typeof publicId !== 'string') return;
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType || 'image' });
    } catch (err) {
      console.warn(`[Cloudinary] Non-blocking delete failed for ${publicId}: ${err.message}`);
    }
  },
};

/**
 * Local disk fallback provider (used only if Cloudinary env vars are missing).
 */
const localProvider = {
  async upload(file, category = 'misc') {
    validateFileBuffer(file, category);
    const safeFolder =
      category === 'profile' || category === 'avatars'
        ? 'students/profile'
        : category.replace(/[^a-z0-9_/-]/gi, '') || 'misc';
    const targetDir = path.join(UPLOADS_ROOT, safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const ext = MIME_EXT_MAP[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '';
    const filename = `${crypto.randomBytes(16).toString('hex')}${ext}`;
    const fullPath = path.join(targetDir, filename);

    await fs.writeFile(fullPath, file.buffer);
    const url = `/uploads/${safeFolder}/${filename}`;
    return {
      url,
      secureUrl: url,
      publicId: `${safeFolder}/${filename}`,
      resourceType: inferResourceKind(file.mimetype) === 'audio' ? 'video' : inferResourceKind(file.mimetype) === 'pdf' ? 'raw' : 'image',
      bytes: file.size,
      format: ext.replace('.', ''),
      width: null,
      height: null,
      name: file.originalname || filename,
      mimeType: file.mimetype,
      size: file.size,
    };
  },

  async delete(publicIdOrUrl) {
    if (!publicIdOrUrl || typeof publicIdOrUrl !== 'string') return;
    const relative = publicIdOrUrl.startsWith('/uploads/')
      ? publicIdOrUrl.replace(/^\/uploads\//, '')
      : publicIdOrUrl;
    const target = path.resolve(UPLOADS_ROOT, relative);
    if (!target.startsWith(UPLOADS_ROOT)) return;
    try {
      await fs.unlink(target);
    } catch {
      // Ignore missing files
    }
  },
};

const activeProvider = isCloudinaryConfigured ? cloudinaryProvider : localProvider;

/**
 * Unified storage service abstraction.
 * Defaults to Cloudinary when env vars are set, with local disk fallback for dev.
 */
export const storageService = {
  async upload(file, category = 'misc') {
    if (!file || !file.buffer) return null;
    return activeProvider.upload(file, category);
  },

  // Backward-compatible alias used by existing controllers
  async saveFile(file, category = 'misc') {
    return this.upload(file, category);
  },

  async saveFiles(files = [], category = 'misc') {
    const saved = [];
    for (const f of files) {
      const result = await this.upload(f, category);
      if (result) saved.push(result);
    }
    return saved;
  },

  async delete(publicIdOrUrl, resourceType = 'image') {
    if (!publicIdOrUrl) return;
    if (isCloudinaryConfigured) {
      // Skip local paths if mixed historical data exists
      if (typeof publicIdOrUrl === 'string' && publicIdOrUrl.startsWith('/uploads/')) {
        return localProvider.delete(publicIdOrUrl);
      }
      return cloudinaryProvider.delete(publicIdOrUrl, resourceType);
    }
    return localProvider.delete(publicIdOrUrl);
  },

  // Backward-compatible alias
  async deleteFile(publicIdOrUrl, resourceType = 'image') {
    return this.delete(publicIdOrUrl, resourceType);
  },

  async listOrphanedProfileAssetsOlderThan(cutoffDate) {
    if (!isCloudinaryConfigured) return [];
    const prefix = `${env.cloudinary.folder}/students/profile`;
    try {
      const res = await cloudinary.api.resources({
        type: 'upload',
        prefix,
        resource_type: 'image',
        max_results: 200,
      });
      return (res.resources || []).filter((r) => new Date(r.created_at) < cutoffDate);
    } catch (err) {
      console.warn('[Cloudinary] Cleanup list failed:', err.message);
      return [];
    }
  },
};
