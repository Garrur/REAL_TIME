import prisma from '../config/prisma.js';
import { getRedisClient } from '../config/redis.js';
import { AppError } from './errorHandler.js';
import crypto from 'crypto';

// Cache verified API keys for 5 minutes to reduce DB round-trips
const CACHE_TTL = 300;

export async function apiKeyAuth(req, res, next) {
  try {
    const rawKey = req.headers['x-api-key'];
    if (!rawKey) {
      throw new AppError('Missing x-api-key header', 401);
    }

    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const cacheKey = `apikey:${keyHash}`;

    const redis = getRedisClient();
    let tenantData = null;

    // Try cache first
    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        tenantData = typeof cached === 'string' ? JSON.parse(cached) : cached;
      }
    } catch (_) {/* redis miss, fall through */}

    if (!tenantData) {
      const apiKey = await prisma.apiKey.findUnique({
        where: { keyHash },
        include: { tenant: { select: { id: true, name: true, plan: true, isActive: true } } },
      });

      if (!apiKey || !apiKey.isActive || !apiKey.tenant.isActive) {
        throw new AppError('Invalid or inactive API key', 401);
      }

      tenantData = {
        tenantId: apiKey.tenantId,
        tenantName: apiKey.tenant.name,
        plan: apiKey.tenant.plan,
        rateLimit: apiKey.rateLimit,
        apiKeyId: apiKey.id,
      };

      // Cache it
      try {
        await redis.set(cacheKey, JSON.stringify(tenantData), { ex: CACHE_TTL });
      } catch (_) {/* non-critical */}

      // Update last used (non-blocking)
      prisma.apiKey.update({
        where: { id: apiKey.id },
        data: { lastUsedAt: new Date(), totalCalls: { increment: 1 } },
      }).catch(() => {});
    }

    req.tenant = tenantData;
    next();
  } catch (err) {
    next(err);
  }
}
