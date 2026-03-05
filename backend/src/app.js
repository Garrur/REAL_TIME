import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

import { slowRequestLogger } from './middleware/slowLogger.js';
import { errorHandler } from './middleware/errorHandler.js';
import logger from './utils/logger.js';

import { health } from './controllers/healthController.js';
import authRoutes    from './routes/authRoutes.js';
import eventRoutes   from './routes/eventRoutes.js';
import metricsRoutes from './routes/metricsRoutes.js';
import apiKeyRoutes  from './routes/apiKeyRoutes.js';
import tenantRoutes  from './routes/tenantRoutes.js';
import queueRoutes   from './routes/queueRoutes.js';

export function createApp() {
  const app = express();

  // ── Security Middleware ───────────────────────────────────────────────────
  app.use(helmet());
  app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  }));

  // ── Global Rate Limit (DDoS guard) ────────────────────────────────────────
  app.use(rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS)   || 1000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests, please try again later.' },
  }));

  // ── Body Parsing ──────────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // ── Request Logging ───────────────────────────────────────────────────────
  app.use((req, _res, next) => {
    logger.info({ msg: 'Incoming request', method: req.method, url: req.url });
    next();
  });

  // ── Slow Request Tracker ──────────────────────────────────────────────────
  app.use(slowRequestLogger());

  // ── Routes ────────────────────────────────────────────────────────────────
  app.get('/health', health);

  app.use('/api/v1/auth',     authRoutes);
  app.use('/api/v1/events',   eventRoutes);
  app.use('/api/v1/metrics',  metricsRoutes);
  app.use('/api/v1/api-keys', apiKeyRoutes);
  app.use('/api/v1/tenants',  tenantRoutes);
  app.use('/api/v1/queue',    queueRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ success: false, error: `Cannot ${req.method} ${req.url}` });
  });

  // ── Centralized Error Handler ─────────────────────────────────────────────
  app.use(errorHandler);

  return app;
}
