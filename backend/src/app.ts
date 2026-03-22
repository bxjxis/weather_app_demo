import express from 'express';
import helmet from 'helmet';
import { v4 as uuidv4 } from 'uuid';
import { corsMiddleware } from './middleware/cors';
import { requestLogger } from './middleware/requestLogger';
import { rateLimiter } from './middleware/rateLimiter';
import { notFound } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';
import { router } from './routes';

export function createApp() {
  const app = express();

  // 1. Security headers
  app.use(helmet());

  // 2. CORS
  app.use(corsMiddleware);

  // 3. Request ID
  app.use((req, _res, next) => {
    req.id = uuidv4();
    next();
  });

  // 4. Request logger
  app.use(requestLogger);

  // 5. Body parsers
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));

  // 6. Rate limiter
  app.use('/api/', rateLimiter);

  // 7. API routes
  app.use('/api/v1', router);

  // 8. Health check
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // 9. 404 fallback
  app.use(notFound);

  // 10. Global error handler (must be last)
  app.use(errorHandler);

  return app;
}
