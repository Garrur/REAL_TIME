import { metricsRepo } from '../repositories/metricsRepo.js';
import { eventRepo } from '../repositories/eventRepo.js';
import { cache, CacheKeys } from '../cache/cacheClient.js';
import logger from '../utils/logger.js';

// ── Aggregation Windows ───────────────────────────────────────────────────────
const WINDOWS = {
  '1m':  60 * 1000,
  '5m':  5  * 60 * 1000,
  '1h':  60 * 60 * 1000,
  '1d':  24 * 60 * 60 * 1000,
};

export const aggregationService = {
  // Compute and persist aggregated metrics for a tenant over a window
  async aggregate(tenantId, windowKey = '1m') {
    const windowMs = WINDOWS[windowKey] || WINDOWS['1m'];
    const now = new Date();
    const periodEnd = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
    const periodStart = new Date(periodEnd.getTime() - windowMs);

    try {
      // Event count
      const count = await eventRepo.countByTenant(tenantId, periodStart, periodEnd);

      // Top event types (stored as metadata)
      const topEvents = await eventRepo.topEventTypes(tenantId, periodStart, periodEnd, 5);

      // Unique users (raw SQL)
      const uniqueUsers = await getUniqueUsers(tenantId, periodStart, periodEnd);

      // Error events (event_type contains 'error')
      const errorCount = await countErrors(tenantId, periodStart, periodEnd);

      // Upsert each metric type
      await Promise.all([
        metricsRepo.upsertMetric({ tenantId, window: windowKey, metricType: 'event_count', value: count, periodStart, periodEnd }),
        metricsRepo.upsertMetric({ tenantId, window: windowKey, metricType: 'unique_users', value: uniqueUsers, periodStart, periodEnd }),
        metricsRepo.upsertMetric({ tenantId, window: windowKey, metricType: 'error_count', value: errorCount, periodStart, periodEnd }),
        metricsRepo.upsertMetric({ tenantId, window: windowKey, metricType: 'top_events', value: count, metadata: { events: topEvents }, periodStart, periodEnd }),
      ]);

      // Invalidate cache
      await cache.del(CacheKeys.metrics(tenantId, windowKey));

      logger.info({ msg: 'Aggregation complete', tenantId, window: windowKey, count });
      return { count, uniqueUsers, errorCount, topEvents };
    } catch (err) {
      logger.error({ msg: 'Aggregation failed', tenantId, window: windowKey, err: err.message });
      throw err;
    }
  },

  async getMetrics(tenantId, window = '1h', startDate, endDate) {
    const cacheKey = CacheKeys.metrics(tenantId, window);
    return cache.getOrSet(
      cacheKey,
      () => metricsRepo.findByTenant({ tenantId, window, startDate, endDate }),
      300
    );
  },

  async getAllTenantsComparison(window, startDate, endDate) {
    return metricsRepo.allTenantsComparison(window, 'event_count', new Date(startDate), new Date(endDate));
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
import prisma from '../config/prisma.js';

async function getUniqueUsers(tenantId, start, end) {
  const rows = await prisma.event.groupBy({
    by: ['userId'],
    where: { tenantId, timestamp: { gte: start, lte: end } },
  });
  return rows.length;
}

async function countErrors(tenantId, start, end) {
  return prisma.event.count({
    where: {
      tenantId,
      timestamp: { gte: start, lte: end },
      eventType: { contains: 'error' },
    },
  });
}
