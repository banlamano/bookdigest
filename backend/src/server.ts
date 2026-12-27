import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.routes';
import bookRoutes from './routes/book.routes';
import userRoutes from './routes/user.routes';
import categoryRoutes from './routes/category.routes';
import paymentRoutes from './routes/payment.routes';
import progressRoutes from './routes/progress.routes';
import seedRoutes from './routes/seed.routes';
import regenerateRoutes from './routes/regenerate.routes';
import adminRoutes from './routes/admin.routes';
import adminSimpleRoutes from './routes/admin-simple.routes';
import emailCaptureRoutes from './routes/email-capture.routes';
import updateCoversRoutes from './routes/update-covers.routes';
import addCoversRoutes from './routes/add-covers.routes';
import addDescriptionsRoutes from './routes/add-descriptions.routes';
import fixCoversRoutes from './routes/fix-covers.routes';
import listBooksRoutes from './routes/list-books.routes';
import adminPanelRoutes from './routes/admin-panel.routes';
import enableAudioRoutes from './routes/enable-audio.routes';
import testPromptRoutes from './routes/test-prompt.routes';
import dbInfoRoutes from './routes/db-info.routes';
import germanRoutes from './routes/german.routes';
import cronRoutes from './routes/cron.routes';
import broadcastRoutes from './routes/broadcast.routes';
import unsubscribeRoutes from './routes/unsubscribe.routes';
import { startStreakWarningCron } from './jobs/streak-warning.job';
import { startSeoReportCron } from './jobs/seo-report.job';
import { errorHandler } from './middleware/error.middleware';
import { logger } from './utils/logger';
dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 5000;

// Trust proxy - required for Render.com and rate limiting
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: [
    'https://bookdigest-iota.vercel.app',
    'https://book-digest.com',
    'https://www.book-digest.com',
    'http://localhost:3000',
    process.env.CORS_ORIGIN,
    process.env.CLIENT_URL
  ].filter(Boolean),
  credentials: true,
}));

// Rate limiting
//
// Requests arrive via Cloudflare → Render, so req.ip is a proxy address shared
// by many visitors, and every server render on Vercel comes from Vercel's few
// egress IPs. With one 100-request bucket for all of that, any burst of
// crawler/bot traffic left the bucket at 0 and the frontend turned every book
// and category page into a 404 (seen 2026-12-27: /api/* → 429 on first call).
// Key on the real client IP, and give the public read endpoints the site's
// pages are rendered from a much larger bucket than writes/auth.
const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000');
const clientKey = (req: express.Request) =>
  (req.headers['cf-connecting-ip'] as string | undefined) || req.ip || 'unknown';
const isPublicRead = (req: express.Request) =>
  req.method === 'GET' && /^\/(books|categories)(\/|$)/.test(req.path);

app.use('/api', rateLimit({
  windowMs,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  keyGenerator: clientKey,
  skip: isPublicRead,
  message: 'Too many requests from this IP, please try again later.',
}));
app.use('/api', rateLimit({
  windowMs,
  max: parseInt(process.env.RATE_LIMIT_PUBLIC_MAX_REQUESTS || '5000'),
  keyGenerator: clientKey,
  skip: (req) => !isPublicRead(req),
  message: 'Too many requests from this IP, please try again later.',
}));

// Stripe webhook MUST use raw body and MUST be registered before express.json()
// This ensures Stripe signature verification works reliably.
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// Body parsing middleware for all other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api', progressRoutes);
app.use('/api', seedRoutes);
app.use('/api/admin', regenerateRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin-simple', adminSimpleRoutes);
app.use('/api/email-capture', emailCaptureRoutes);
app.use('/api/admin', updateCoversRoutes);
app.use('/api/admin', addCoversRoutes);
app.use('/api/admin', addDescriptionsRoutes);
app.use('/api/admin', fixCoversRoutes);
app.use('/api/admin-simple', listBooksRoutes);
app.use('/api/admin-panel', adminPanelRoutes);
app.use('/api/admin', enableAudioRoutes);
app.use('/api/admin', testPromptRoutes);
app.use('/api/admin', dbInfoRoutes);
app.use('/api/admin', germanRoutes);
app.use('/api/cron', cronRoutes);
app.use('/api/broadcast', broadcastRoutes);
app.use('/api/unsubscribe', unsubscribeRoutes);

// Error handling
app.use(errorHandler);

// Auto-update book covers on startup (runs once when server starts)
async function updateCoversOnStartup() {
  // Run on startup (checks if books need updating)
  logger.info('🔄 Checking for cover updates...');
  
  try {
    const { runCoverUpdate } = await import('./scripts/update-covers-helper');
    const result = await runCoverUpdate();
    logger.info(`✅ Cover update complete: ${result.updated} updated, ${result.skipped} skipped`);
    return result;
  } catch (error: any) {
    logger.warn('⚠️ Cover update failed (non-critical):', error.message);
    return { updated: 0, skipped: 0, errors: 1, total: 0 };
  }
}

// Start server
app.listen(PORT, async () => {
  logger.info(`🚀 Server running on port ${PORT}`);
  logger.info(`📚 Environment: ${process.env.NODE_ENV}`);
  
  // Run cover update in background (don't block server startup)
  updateCoversOnStartup().catch(err =>
    logger.warn('Cover update background task failed:', err)
  );

  // Schedule daily streak-loss warning emails (18:00 UTC).
  // Works only while the backend dyno is awake; an external scheduler
  // hitting POST /api/cron/streak-warnings is the always-on backup.
  try {
    startStreakWarningCron();
  } catch (err) {
    logger.warn('Failed to start streak-warning cron:', err);
  }

  // Weekly SEO health report email (Mondays 08:00 UTC). Same caveat: an
  // external scheduler hitting POST /api/cron/seo-report is the backup.
  try {
    startSeoReportCron();
  } catch (err) {
    logger.warn('Failed to start SEO report cron:', err);
  }
});

export default app;
