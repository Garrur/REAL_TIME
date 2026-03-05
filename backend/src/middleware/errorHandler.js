import logger from '../utils/logger.js';
import prisma from '../config/prisma.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Centralized error handler middleware
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  // Log error
  logger.error({
    err: { message: err.message, stack: err.stack, code: err.code },
    req: { method: req.method, url: req.url, tenantId: req.tenant?.tenantId },
    statusCode,
  });

  // Persist system errors to DB (non-blocking, only for 5xx)
  if (statusCode >= 500) {
    prisma.systemLog.create({
      data: {
        level: 'ERROR',
        source: 'api',
        message: err.message,
        metadata: {
          url: req.url,
          method: req.method,
          tenantId: req.tenant?.tenantId || null,
          stack: isProduction ? undefined : err.stack,
        },
      },
    }).catch(() => {});
  }

  // Prisma known errors
  if (err.code === 'P2002') {
    return res.status(409).json({ success: false, error: 'Duplicate entry — resource already exists.' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, error: 'Record not found.' });
  }

  res.status(statusCode).json({
    success: false,
    error: err.message || 'Internal Server Error',
    ...(err.details && { details: err.details }),
    ...(!isProduction && { stack: err.stack }),
  });
}

// Async wrapper — eliminates try/catch boilerplate in controllers
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
