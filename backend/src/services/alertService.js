import prisma from '../config/prisma.js';
import logger from '../utils/logger.js';

const ALERT_ERROR_THRESHOLD = parseFloat(process.env.ALERT_ERROR_THRESHOLD) || 0.05;
const ALERT_QUEUE_THRESHOLD  = parseInt(process.env.ALERT_QUEUE_THRESHOLD) || 10000;

export const alertService = {
  // Check error rate and fire alert if threshold exceeded
  async checkErrorRate(tenantId, errorCount, totalCount) {
    if (totalCount === 0) return;
    const rate = errorCount / totalCount;

    if (rate > ALERT_ERROR_THRESHOLD) {
      const message = `Error rate alert: ${(rate * 100).toFixed(2)}% (threshold: ${ALERT_ERROR_THRESHOLD * 100}%)`;
      await this.createAlert('ALERT', 'alert', message, { tenantId, errorCount, totalCount, rate });
      return { triggered: true, rate };
    }
    return { triggered: false, rate };
  },

  // Check queue backlog
  async checkQueueBacklog(backlogSize) {
    if (backlogSize > ALERT_QUEUE_THRESHOLD) {
      const message = `Queue backlog alert: ${backlogSize} pending items (threshold: ${ALERT_QUEUE_THRESHOLD})`;
      await this.createAlert('ALERT', 'alert', message, { backlogSize });
      return { triggered: true, backlogSize };
    }
    return { triggered: false };
  },

  async createAlert(level, source, message, metadata = {}) {
    try {
      const log = await prisma.systemLog.create({
        data: { level, source, message, metadata },
      });
      logger.warn({ msg: `[ALERT] ${message}`, metadata });
      return log;
    } catch (err) {
      logger.error({ msg: 'Failed to save alert', err: err.message });
    }
  },

  async getRecentAlerts(limit = 20) {
    return prisma.systemLog.findMany({
      where: { level: { in: ['ALERT', 'ERROR', 'WARN'] } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },

  async resolveAlert(id) {
    return prisma.systemLog.update({ where: { id }, data: { resolved: true } });
  },
};
