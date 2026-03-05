import { aggregationService } from '../services/aggregationService.js';
import { eventRepo } from '../repositories/eventRepo.js';
import { tenantRepo } from '../repositories/tenantRepo.js';
import { alertService } from '../services/alertService.js';
import { broadcast } from '../websocket/broadcaster.js';
import logger from '../utils/logger.js';
import cron from 'node-cron';

// Simulate queue state since BullMQ can't run on Upstash REST
let queueState = {
  pending: 0,
  processed: 0,
  failed: 0,
  lastRun: null,
};

// ── Main Aggregation Worker (runs every minute) ───────────────────────────────
export function startAggregationWorker() {
  logger.info('Aggregation worker started');

  // Every minute: aggregate 1m and 5m windows
  cron.schedule('* * * * *', async () => {
    await runAggregationCycle(['1m', '5m']);
  });

  // Every hour: aggregate 1h window
  cron.schedule('0 * * * *', async () => {
    await runAggregationCycle(['1h']);
  });

  // Every day at midnight: aggregate 1d window + cleanup
  cron.schedule('0 0 * * *', async () => {
    await runAggregationCycle(['1d']);
    await runCleanup();
  });
}

async function runAggregationCycle(windows) {
  try {
    queueState.pending++;
    const tenants = await tenantRepo.findAll();

    for (const tenant of tenants) {
      for (const window of windows) {
        try {
          const result = await aggregationService.aggregate(tenant.id, window);

          // Alert check on every 1m cycle
          if (window === '1m') {
            const alert = await alertService.checkErrorRate(tenant.id, result.errorCount, result.count);

            // Broadcast live metrics to dashboard
            const payload = {
              tenantId: tenant.id,
              tenantName: tenant.name,
              window,
              eventCount: result.count,
              uniqueUsers: result.uniqueUsers,
              errorCount: result.errorCount,
              errorRate: result.count > 0 ? (result.errorCount / result.count) : 0,
              topEvents: result.topEvents,
              alertTriggered: alert?.triggered || false,
              timestamp: new Date().toISOString(),
            };
            
            // Send to tenant room
            broadcast(tenant.id, 'metrics:update', payload);
            
            // Also send to admin room so Super Admins can see live global metrics
            broadcast('admin', 'metrics:update', payload);
          }

          queueState.processed++;
        } catch (err) {
          queueState.failed++;
          logger.error({ msg: 'Worker aggregation error', tenantId: tenant.id, window, err: err.message });
        }
      }
    }

    queueState.pending = Math.max(0, queueState.pending - 1);
    queueState.lastRun = new Date().toISOString();

    // Broadcast system health
    broadcastSystemStats();

  } catch (err) {
    logger.error({ msg: 'Aggregation cycle failed', err: err.message });
  }
}

async function runCleanup() {
  try {
    const deleted = await eventRepo.deleteOlderThan(90);
    logger.info({ msg: 'Cleanup complete', deleted });
  } catch (err) {
    logger.error({ msg: 'Cleanup failed', err: err.message });
  }
}

function broadcastSystemStats() {
  const stats = getQueueStats();
  broadcast('admin', 'system:health', stats);
  alertService.checkQueueBacklog(stats.pending).catch(() => {});
}

export function getQueueStats() {
  return {
    ...queueState,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memoryMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
  };
}

// Dead-letter queue simulation (failed jobs tracker)
export const deadLetterQueue = {
  jobs: [],
  add(job) {
    this.jobs.push({ ...job, failedAt: new Date().toISOString() });
    if (this.jobs.length > 100) this.jobs.shift(); // cap at 100
  },
  list() {
    return this.jobs;
  },
};
