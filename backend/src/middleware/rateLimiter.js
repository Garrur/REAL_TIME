import { getRedisClient } from '../config/redis.js';
import { AppError } from './errorHandler.js';

// Sliding window rate limiter using Upstash Redis INCR + EXPIRE
export function tenantRateLimiter() {
  return async (req, res, next) => {
    try {
      const tenant = req.tenant;
      if (!tenant) return next();

      const redis = getRedisClient();
      const windowSec = 60; // 1 minute window
      const limit = tenant.rateLimit || parseInt(process.env.EVENTS_RATE_LIMIT_PER_TENANT) || 5000;
      const key = `ratelimit:tenant:${tenant.tenantId}:${Math.floor(Date.now() / (windowSec * 1000))}`;

      let current;
      try {
        current = await redis.incr(key);
        if (current === 1) {
          await redis.expire(key, windowSec);
        }
      } catch (_) {
        // Redis failure → fail open (don't block traffic)
        return next();
      }

      res.setHeader('X-RateLimit-Limit', limit);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - current));
      res.setHeader('X-RateLimit-Reset', Math.ceil(Date.now() / (windowSec * 1000)) * windowSec);

      if (current > limit) {
        throw new AppError(`Rate limit exceeded for tenant. Limit: ${limit}/min`, 429);
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
