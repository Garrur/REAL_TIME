import { getRedisClient } from '../config/redis.js';
import logger from '../utils/logger.js';

const DEFAULT_TTL = 300; // 5 minutes

export const cache = {
  async get(key) {
    try {
      const redis = getRedisClient();
      const val = await redis.get(key);
      if (!val) return null;
      return typeof val === 'string' ? JSON.parse(val) : val;
    } catch (err) {
      logger.warn({ msg: 'Cache GET failed', key, err: err.message });
      return null;
    }
  },

  async set(key, value, ttlSeconds = DEFAULT_TTL) {
    try {
      const redis = getRedisClient();
      await redis.set(key, JSON.stringify(value), { ex: ttlSeconds });
    } catch (err) {
      logger.warn({ msg: 'Cache SET failed', key, err: err.message });
    }
  },

  async del(key) {
    try {
      const redis = getRedisClient();
      await redis.del(key);
    } catch (err) {
      logger.warn({ msg: 'Cache DEL failed', key, err: err.message });
    }
  },

  async delPattern(pattern) {
    // Upstash REST doesn't support SCAN, so we track invalidation by key sets
    logger.warn({ msg: 'Pattern delete not supported on Upstash REST, use explicit keys', pattern });
  },

  // Wrapped cache-or-compute pattern
  async getOrSet(key, fetchFn, ttlSeconds = DEFAULT_TTL) {
    const cached = await this.get(key);
    if (cached !== null) return cached;
    const fresh = await fetchFn();
    await this.set(key, fresh, ttlSeconds);
    return fresh;
  },
};

// Cache key builders
export const CacheKeys = {
  metrics: (tenantId, window) => `metrics:${tenantId}:${window}`,
  tenantUsage: (tenantId, date) => `usage:${tenantId}:${date}`,
  apiKey: (keyHash) => `apikey:${keyHash}`,
  queueStats: () => 'queue:stats',
  activeUsers: (tenantId) => `active_users:${tenantId}`,
  eventTypes: (tenantId) => `event_types:${tenantId}`,
};
