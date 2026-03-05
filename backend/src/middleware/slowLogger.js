import logger from '../utils/logger.js';
import prisma from '../config/prisma.js';

const SLOW_THRESHOLD_MS = parseInt(process.env.SLOW_REQUEST_THRESHOLD_MS) || 2000;

export function slowRequestLogger() {
  return (req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
      const durationMs = Date.now() - start;

      if (durationMs >= SLOW_THRESHOLD_MS) {
        logger.warn({
          msg: '[SLOW REQUEST]',
          method: req.method,
          url: req.url,
          durationMs,
          statusCode: res.statusCode,
          tenantId: req.tenant?.tenantId,
        });

        // Persist as WARN log (non-blocking)
        prisma.systemLog.create({
          data: {
            level: 'WARN',
            source: 'api',
            message: `Slow endpoint: ${req.method} ${req.url} took ${durationMs}ms`,
            metadata: { durationMs, statusCode: res.statusCode, tenantId: req.tenant?.tenantId || null },
          },
        }).catch(() => {});
      }
    });

    next();
  };
}
