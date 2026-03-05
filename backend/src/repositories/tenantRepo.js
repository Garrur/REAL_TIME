import prisma from '../config/prisma.js';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

export const tenantRepo = {
  async findById(id) {
    return prisma.tenant.findUnique({ where: { id } });
  },
  async findAll() {
    return prisma.tenant.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  },
  async create({ name, plan }) {
    return prisma.tenant.create({ data: { name, plan } });
  },
};

export const apiKeyRepo = {
  // Generate a new API key for a tenant
  async create(tenantId, label, rateLimit = 5000) {
    const rawKey = `ak_live_${uuidv4().replace(/-/g, '')}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const keyPrefix = rawKey.slice(0, 16);

    await prisma.apiKey.create({
      data: { tenantId, keyHash, keyPrefix, label, rateLimit },
    });

    // Return raw key ONCE — never stored in plain text
    return { rawKey, keyPrefix, label };
  },

  async list(tenantId = null) {
    return prisma.apiKey.findMany({
      where: tenantId ? { tenantId } : {},
      select: { 
        id: true, 
        keyPrefix: true, 
        label: true, 
        rateLimit: true, 
        isActive: true, 
        lastUsedAt: true, 
        totalCalls: true, 
        createdAt: true,
        tenant: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async revoke(id, tenantId) {
    // If tenantId is undefined (SUPER_ADMIN), revoke by id only
    return prisma.apiKey.update({
      where: { id },
      data: { isActive: false },
    });
  },
};

export const userRepo = {
  async findByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },
  async create({ email, passwordHash, role, tenantId }) {
    return prisma.user.create({ data: { email, passwordHash, role, tenantId } });
  },
};

export const tenantUsageRepo = {
  async upsertDaily(tenantId, date, increments) {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);

    const existing = await prisma.tenantUsage.findFirst({ where: { tenantId, date: dayStart } });
    if (existing) {
      return prisma.tenantUsage.update({
        where: { id: existing.id },
        data: {
          eventCount: { increment: increments.eventCount || 0 },
          apiCalls: { increment: increments.apiCalls || 0 },
          errorCount: { increment: increments.errorCount || 0 },
        },
      });
    }
    return prisma.tenantUsage.create({
      data: { tenantId, date: dayStart, ...increments },
    });
  },

  async findByTenantRange(tenantId, startDate, endDate) {
    return prisma.tenantUsage.findMany({
      where: { tenantId, date: { gte: new Date(startDate), lte: new Date(endDate) } },
      orderBy: { date: 'asc' },
    });
  },
};
