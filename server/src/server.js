import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { seedDefaultTeacher } from './utils/seedTeacher.js';
import { startCleanupCron } from './jobs/cleanupSignupPhotos.js';
import { startMonthlyFeesCron } from './jobs/generateMonthlyFeesCron.js';
import { backfillBillingStartMonth } from './jobs/backfillBillingStartMonth.js';
import { createApp } from './app.js';

async function bootstrap() {
  const conn = await connectDB();
  await seedDefaultTeacher();
  await backfillBillingStartMonth();
  startCleanupCron();
  startMonthlyFeesCron();

  const PORT = process.env.PORT || 5001;
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[${env.appName}] [Server] API running on port ${PORT} (db: "${conn.connection.name}", env: ${env.nodeEnv})`
    );
  });
}

bootstrap().catch((err) => {
  console.error('[Fatal] Failed to start server:', err);
  process.exit(1);
});
