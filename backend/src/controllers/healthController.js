import { asyncHandler } from '../middleware/errorHandler.js';
import { getQueueStats, deadLetterQueue } from '../workers/aggregationWorker.js';
import prisma from '../config/prisma.js';
import { healthCheck as redisHealthCheck } from '../config/redis.js';

// GET /health
export const health = asyncHandler(async (req, res) => {
  const start = Date.now();

  // Check DB
  let dbStatus = 'healthy';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'unhealthy';
  }

  // Check Redis
  const redisHealth = await redisHealthCheck();
  const latency = Date.now() - start;

  const status = dbStatus === 'healthy' && redisHealth.status === 'healthy' ? 'healthy' : 'degraded';

  res.status(status === 'healthy' ? 200 : 503).json({
    status,
    latencyMs: latency,
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    services: {
      database: dbStatus,
      redis: redisHealth.status,
    },
    memory: {
      heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      heapTotalMB: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
    },
  });
});

// GET /api/v1/queue/status
export const queueStatus = asyncHandler(async (req, res) => {
  const stats = getQueueStats();
  res.json({ success: true, data: stats });
});

// GET /api/v1/queue/dead-letter
export const deadLetter = asyncHandler(async (req, res) => {
  res.json({ success: true, data: deadLetterQueue.list() });
});
