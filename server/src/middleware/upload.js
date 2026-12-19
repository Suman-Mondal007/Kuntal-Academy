import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
]);
const DOC_MIMES = new Set(['application/pdf', ...IMAGE_MIMES]);

const memoryStorage = multer.memoryStorage();

export function createUploadMiddleware({
  allowedMimes = DOC_MIMES,
  maxFileSize = 5 * 1024 * 1024,
} = {}) {
  return multer({
    storage: memoryStorage,
    limits: { fileSize: maxFileSize },
    fileFilter: (_req, file, cb) => {
      // Strip codec suffixes such as "audio/webm;codecs=opus"
      const baseMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();
      file.mimetype = baseMime;
      if (!allowedMimes.has(baseMime)) {
        return cb(new AppError(`Unsupported file type: ${baseMime || 'unknown'}`, 400));
      }
      cb(null, true);
    },
  });
}

export const uploadDoubtMedia = multer({
  storage: memoryStorage,
  limits: { fileSize: 10 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => {
    const baseMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();
    file.mimetype = baseMime;
    if (file.fieldname === 'images') {
      if (!IMAGE_MIMES.has(baseMime)) {
        return cb(new AppError('Doubt images must be JPG, PNG, or WEBP.', 400));
      }
      return cb(null, true);
    }
    if (file.fieldname === 'audio') {
      if (!AUDIO_MIMES.has(baseMime)) {
        return cb(new AppError('Unsupported audio recording format.', 400));
      }
      return cb(null, true);
    }
    return cb(new AppError('Unexpected upload field.', 400));
  },
}).fields([
  { name: 'images', maxCount: 3 },
  { name: 'audio', maxCount: 1 },
]);

export const uploadProfilePhoto = createUploadMiddleware({
  allowedMimes: IMAGE_MIMES,
  maxFileSize: 2 * 1024 * 1024,
}).single('photo');

export const uploadStudyMaterial = createUploadMiddleware({
  allowedMimes: DOC_MIMES,
  maxFileSize: 10 * 1024 * 1024,
}).single('file');

export const uploadHomeworkFiles = createUploadMiddleware({
  allowedMimes: DOC_MIMES,
  maxFileSize: 8 * 1024 * 1024,
}).array('files', 4);

export const uploadPaymentScreenshot = createUploadMiddleware({
  allowedMimes: IMAGE_MIMES,
  maxFileSize: 5 * 1024 * 1024,
}).single('screenshot');

export const uploadQrImage = createUploadMiddleware({
  allowedMimes: IMAGE_MIMES,
  maxFileSize: 5 * 1024 * 1024,
}).single('qr');
