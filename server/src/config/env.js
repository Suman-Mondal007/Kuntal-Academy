import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const appName = (process.env.APP_NAME || 'Kuntal Academy').trim();

// Require explicit JWT_SECRET (>= 32 chars) in ALL environments — no hardcoded fallback.
const jwtSecret = (process.env.JWT_SECRET || '').trim();
if (!jwtSecret || jwtSecret.length < 32) {
  console.error(
    `[Fatal] [${appName}] JWT_SECRET must be set in environment and be at least 32 characters long. Exiting.`
  );
  process.exit(1);
}

// Require explicit MONGO_URI with its own database name in ALL environments.
const mongoUri = (process.env.MONGO_URI || '').trim();
if (!mongoUri) {
  console.error(
    `[Fatal] [${appName}] MONGO_URI must be set in environment (including its own database name). Exiting.`
  );
  process.exit(1);
}

const rawSameSite = (process.env.COOKIE_SAMESITE || 'lax').trim().toLowerCase();
const cookieSameSite = ['lax', 'strict', 'none'].includes(rawSameSite) ? rawSameSite : 'lax';
const cookiePrefix = (process.env.COOKIE_PREFIX || 'ka_').trim();
const cookieName = (process.env.COOKIE_NAME || `${cookiePrefix}token`).trim();

export const env = {
  appName,
  nodeEnv,
  isProd: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5001,
  mongoUri,
  jwtSecret,
  jwtIssuer: (process.env.JWT_ISSUER || 'kuntal-academy').trim(),
  jwtAudience: (process.env.JWT_AUDIENCE || 'kuntal-academy').trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookiePrefix,
  cookieName,
  cookieSameSite,
  receiptPrefix: (process.env.RECEIPT_PREFIX || 'KA').trim().toUpperCase(),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5174',
  brevo: {
    apiKey: (process.env.BREVO_API_KEY || '').trim(),
    senderEmail: (process.env.BREVO_SENDER_EMAIL || '').trim(),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || `${appName} <no-reply@kuntalacademy.in>`,
  },
  teacherDefault: {
    username: (process.env.TEACHER_DEFAULT_USERNAME || 'teacher').toLowerCase().trim(),
    password: process.env.TEACHER_DEFAULT_PASSWORD || 'teacher',
  },
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    folder: (process.env.CLOUDINARY_FOLDER || 'kuntal-academy').trim().replace(/^\/+|\/+$/g, ''),
  },
};
