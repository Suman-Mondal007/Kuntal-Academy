import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiLimiter, publicTestimonialsLimiter } from './middleware/rateLimiters.js';
import { getPublicTestimonials } from './controllers/feedbackController.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { UPLOADS_ROOT } from './services/storageService.js';
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/student/index.js';
import teacherRoutes from './routes/teacher/index.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      message: 'Sahitya Bhavan API is healthy.',
      data: { env: env.nodeEnv },
    });
  });

  app.use('/uploads', express.static(UPLOADS_ROOT));

  app.use('/api', apiLimiter);
  app.get('/api/public/testimonials', publicTestimonialsLimiter, getPublicTestimonials);
  app.use('/api/auth', authRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/teacher', teacherRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
