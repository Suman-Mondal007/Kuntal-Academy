import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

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

/**
 * Storage service abstraction.
 * Currently stores files on local disk under /server/uploads.
 * Swap saveFile / deleteFile implementations here for S3 or Cloudinary in production.
 */
export const storageService = {
  async saveFile(file, subfolder = 'general') {
    if (!file || !file.buffer) return null;
    const safeFolder = subfolder.replace(/[^a-z0-9_-]/gi, '') || 'general';
    const targetDir = path.join(UPLOADS_ROOT, safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const ext = MIME_EXT_MAP[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '';
    const filename = `${crypto.randomBytes(16).toString('hex')}${ext}`;
    const fullPath = path.join(targetDir, filename);

    await fs.writeFile(fullPath, file.buffer);
    return {
      url: `/uploads/${safeFolder}/${filename}`,
      name: file.originalname || filename,
      mimeType: file.mimetype,
      size: file.size,
    };
  },

  async saveFiles(files = [], subfolder = 'general') {
    const saved = [];
    for (const f of files) {
      const result = await this.saveFile(f, subfolder);
      if (result) saved.push(result);
    }
    return saved;
  },

  async deleteFile(fileUrl) {
    if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('/uploads/')) return;
    const relative = fileUrl.replace(/^\/uploads\//, '');
    const target = path.resolve(UPLOADS_ROOT, relative);
    if (!target.startsWith(UPLOADS_ROOT)) return;
    try {
      await fs.unlink(target);
    } catch {
      // Ignore missing files
    }
  },
};
