import prisma from '../config/prisma.js';

export const metricsRepo = {
  // Upsert aggregated metric for a window
  async upsert({ tenantId, window, metricType, value, periodStart, periodEnd, metadata = {} }) {
    return prisma.aggregatedMetric.upsert({
      where: {
        // We need a unique constraint — handled via findFirst + update pattern
        id: 'dummy', // will never match, triggers create
      },
      update: {},
      create: { tenantId, window, metricType, value, metadata, periodStart, periodEnd },
    });
  },

  // Better upsert using raw query to handle conflicts
  async upsertMetric({ tenantId, window, metricType, value, periodStart, periodEnd, metadata = {} }) {
    const existing = await prisma.aggregatedMetric.findFirst({
      where: { tenantId, window, metricType, periodStart },
    });

    if (existing) {
      return prisma.aggregatedMetric.update({
        where: { id: existing.id },
        data: { value, metadata, periodEnd, createdAt: new Date() },
      });
    }

    return prisma.aggregatedMetric.create({
      data: { tenantId, window, metricType, value, metadata, periodStart, periodEnd },
    });
  },

  // Get metrics for a tenant within a time range
  async findByTenant({ tenantId, window, metricType, startDate, endDate }) {
    return prisma.aggregatedMetric.findMany({
      where: {
        ...(tenantId ? { tenantId } : {}),
        ...(window && { window }),
        ...(metricType && { metricType }),
        periodStart: { gte: new Date(startDate), lte: new Date(endDate) },
      },
      orderBy: { periodStart: 'asc' },
      select: { window: true, metricType: true, value: true, metadata: true, periodStart: true, periodEnd: true },
    });
  },

  // Get latest metric value (for dashboard widgets)
  async getLatest(tenantId, metricType, window) {
    return prisma.aggregatedMetric.findFirst({
      where: { ...(tenantId ? { tenantId } : {}), metricType, window },
      orderBy: { periodStart: 'desc' },
    });
  },

  // ALL tenants comparison (for admin view)
  async allTenantsComparison(window, metricType, startDate, endDate) {
    const results = await prisma.aggregatedMetric.groupBy({
      by: ['tenantId'],
      where: {
        window,
        metricType,
        periodStart: { gte: startDate, lte: endDate },
      },
      _sum: { value: true },
      orderBy: { _sum: { value: 'desc' } },
      take: 20,
    });
    
    // Fetch tenant names
    if (results.length === 0) return [];
    const tenantIds = results.map(r => r.tenantId);
    const tenants = await prisma.tenant.findMany({
      where: { id: { in: tenantIds } },
      select: { id: true, name: true }
    });
    const tenantMap = new Map(tenants.map(t => [t.id, t.name]));
    
    return results.map(r => ({
      tenantId: r.tenantId,
      tenantName: tenantMap.get(r.tenantId) || 'Unknown',
      total: r._sum.value || 0,
    }));
  },
};
