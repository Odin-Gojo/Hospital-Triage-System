// backend/app.js
import http from 'http';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { isDbConnected } from './config/db.js';
import { initSocket } from './socket/index.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';
import { apiRateLimiter } from './middleware/rateLimit.middleware.js';

const app = express();

// Trust reverse proxy (Render, Heroku, etc.) so rate limiter uses real client IP
app.set('trust proxy', 1);

// 1. Security Headers (SECURITY.md §8)
app.use(helmet());

// 2. CORS allow-list configuration
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!origin) return callback(null, true);
      if (env.CORS_ORIGIN.includes(origin) || env.NODE_ENV === 'development') {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked: Origin ${origin} not in allow-list`));
    },
    credentials: true
  })
);

// 3. Body Parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// 4. Rate Limiter for general endpoints
app.use('/api', apiRateLimiter);

// 5. Health Check Endpoint (ARCHITECTURE.md §16 / F-02)
app.get('/api/health', (req, res) => {
  const connected = isDbConnected();
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    db: connected ? 'connected' : 'disconnected',
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// 6. Mount Domain Routes
app.use('/api', apiRouter);

// 7. 404 Handler for undefined routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `The requested endpoint ${req.method} ${req.originalUrl} does not exist.`
    }
  });
});

// 8. Centralized Error Handler (ARCHITECTURE.md §12)
app.use(errorHandler);

export function createServer(customApp = app) {
  const server = http.createServer(customApp);
  initSocket(server);
  return server;
}

export { app };
