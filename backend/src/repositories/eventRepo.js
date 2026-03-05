import prisma from '../config/prisma.js';

// ─── Event Repository ─────────────────────────────────────────────────────────

export const eventRepo = {
  // Batch insert events
  async insertMany(events) {
    return prisma.event.createMany({ data: events, skipDuplicates: true });
  },

  // Single insert
  async insert(event) {
    return prisma.event.create({ data: event });
  },

  // Cursor-based pagination for events list
  async findByTenant({ tenantId, cursor, limit = 50, startDate, endDate, eventType }) {
    const where = {
      ...(tenantId ? { tenantId } : {}),
      ...(startDate && endDate && { timestamp: { gte: new Date(startDate), lte: new Date(endDate) } }),
      ...(eventType && { eventType }),
    };

    const events = await prisma.event.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      select: { id: true, userId: true, eventType: true, metadata: true, timestamp: true },
    });

    const hasMore = events.length > limit;
    if (hasMore) events.pop();
    const nextCursor = hasMore ? events[events.length - 1]?.id : null;

    return { events, nextCursor, hasMore };
  },

  // Pull unprocessed events for worker (batch)
  async fetchUnprocessed(limit = 200) {
    return prisma.event.findMany({
      where: { processed: false },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
  },

  // Mark events as processed
  async markProcessed(ids) {
    return prisma.event.updateMany({
      where: { id: { in: ids } },
      data: { processed: true },
    });
  },

  // Count by tenant in period
  async countByTenant(tenantId, startDate, endDate) {
    return prisma.event.count({
      where: { tenantId, timestamp: { gte: startDate, lte: endDate } },
    });
  },

  // Group by event type for top events chart
  async topEventTypes(tenantId, startDate, endDate, limit = 10) {
    const results = await prisma.event.groupBy({
      by: ['eventType'],
      where: {
        ...(tenantId ? { tenantId } : {}),
        timestamp: { gte: startDate, lte: endDate },
      },
      _count: { _all: true },
      orderBy: { _count: { eventType: 'desc' } },
      take: limit,
    });
    return results.map(r => ({ eventType: r.eventType, count: r._count._all }));
  },

  // Delete old raw events (retention policy)
  async deleteOlderThan(days = 90) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return prisma.event.deleteMany({ where: { timestamp: { lt: cutoff }, processed: true } });
  },
};
