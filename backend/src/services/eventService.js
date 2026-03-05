import { z } from 'zod';
import { eventRepo } from '../repositories/eventRepo.js';
import { tenantUsageRepo } from '../repositories/tenantRepo.js';
import { cache, CacheKeys } from '../cache/cacheClient.js';
import logger from '../utils/logger.js';

// ── Validation Schema ─────────────────────────────────────────────────────────
export const eventSchema = z.object({
  user_id: z.string().min(1).max(128),
  event_type: z.string().min(1).max(64).regex(/^[a-zA-Z0-9_\-.]+$/, 'event_type must be alphanumeric'),
  metadata: z.record(z.unknown()).optional().default({}),
  timestamp: z.string().datetime().optional(),
});

// ── Event Service ─────────────────────────────────────────────────────────────
export const eventService = {
  async ingest(tenantId, rawPayload) {
    const parsed = eventSchema.parse(rawPayload);

    const event = {
      tenantId,
      userId: parsed.user_id,
      eventType: parsed.event_type,
      metadata: parsed.metadata,
      timestamp: parsed.timestamp ? new Date(parsed.timestamp) : new Date(),
      processed: false,
    };

    // Write directly to DB (Upstash doesn't support BullMQ Lua scripts)
    const inserted = await eventRepo.insert(event);

    // Increment daily usage counter non-blocking
    tenantUsageRepo.upsertDaily(tenantId, new Date(), { eventCount: 1, apiCalls: 1 }).catch(() => {});

    // Invalidate tenant cache
    cache.del(CacheKeys.metrics(tenantId, '1m')).catch(() => {});
    cache.del(CacheKeys.eventTypes(tenantId)).catch(() => {});

    logger.debug({ msg: 'Event ingested', tenantId, eventType: event.eventType, id: inserted.id });
    return { id: inserted.id, queued: true };
  },

  async listForTenant(tenantId, query) {
    return eventRepo.findByTenant({ tenantId, ...query });
  },

  async getTopEventTypes(tenantId, startDate, endDate) {
    const cacheKey = CacheKeys.eventTypes(tenantId);
    return cache.getOrSet(cacheKey, () => eventRepo.topEventTypes(tenantId, new Date(startDate), new Date(endDate)), 60);
  },
};
