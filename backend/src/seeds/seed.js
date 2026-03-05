import 'dotenv/config';
import prisma from '../config/prisma.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
  console.log('🌱 Seeding database...');

  // ── Tenants ───────────────────────────────────────────────────────────────
  const tenant1 = await prisma.tenant.upsert({
    where: { id: 'tenant-acme-001' },
    update: {},
    create: { id: 'tenant-acme-001', name: 'Acme Corp', plan: 'ENTERPRISE' },
  });

  const tenant2 = await prisma.tenant.upsert({
    where: { id: 'tenant-beta-002' },
    update: {},
    create: { id: 'tenant-beta-002', name: 'Beta Startup', plan: 'PRO' },
  });

  const tenant3 = await prisma.tenant.upsert({
    where: { id: 'tenant-demo-003' },
    update: {},
    create: { id: 'tenant-demo-003', name: 'Demo Tenant', plan: 'FREE' },
  });

  console.log('✅ Tenants seeded');

  // ── API Keys ──────────────────────────────────────────────────────────────
  const rawKey1 = `ak_live_acme_${uuidv4().replace(/-/g, '').slice(0, 20)}`;
  const rawKey2 = `ak_live_beta_${uuidv4().replace(/-/g, '').slice(0, 20)}`;

  await prisma.apiKey.upsert({
    where: { keyHash: crypto.createHash('sha256').update(rawKey1).digest('hex') },
    update: {},
    create: {
      tenantId: tenant1.id,
      keyHash: crypto.createHash('sha256').update(rawKey1).digest('hex'),
      keyPrefix: rawKey1.slice(0, 16),
      label: 'Production Key',
      rateLimit: 10000,
    },
  });

  await prisma.apiKey.upsert({
    where: { keyHash: crypto.createHash('sha256').update(rawKey2).digest('hex') },
    update: {},
    create: {
      tenantId: tenant2.id,
      keyHash: crypto.createHash('sha256').update(rawKey2).digest('hex'),
      keyPrefix: rawKey2.slice(0, 16),
      label: 'Dev Key',
      rateLimit: 5000,
    },
  });

  console.log('✅ API Keys seeded');
  console.log(`   Acme API Key: ${rawKey1}`);
  console.log(`   Beta API Key: ${rawKey2}`);

  // ── Admin Users ───────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@123456', 12);
  const viewerHash = await bcrypt.hash('Viewer@123456', 12);

  await prisma.user.upsert({
    where: { email: 'admin@analytics.dev' },
    update: {},
    create: {
      email: 'admin@analytics.dev',
      passwordHash: adminHash,
      role: 'SUPER_ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'viewer@acme.com' },
    update: {},
    create: {
      email: 'viewer@acme.com',
      passwordHash: viewerHash,
      role: 'VIEWER',
      tenantId: tenant1.id,
    },
  });

  console.log('✅ Users seeded');
  console.log('   Super Admin: admin@analytics.dev / Admin@123456');
  console.log('   Viewer:      viewer@acme.com / Viewer@123456');

  // ── Seed Sample Events ────────────────────────────────────────────────────
  const eventTypes = ['page_view', 'button_click', 'api_call', 'user_signup', 'error_404', 'purchase', 'logout'];
  const tenants = [tenant1, tenant2, tenant3];
  const events = [];

  for (let i = 0; i < 500; i++) {
    const tenant = tenants[i % tenants.length];
    const hoursAgo = Math.floor(Math.random() * 48);
    events.push({
      tenantId: tenant.id,
      userId: `user_${Math.floor(Math.random() * 100)}`,
      eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
      metadata: { source: 'seed', index: i },
      timestamp: new Date(Date.now() - hoursAgo * 3600 * 1000),
      processed: true,
    });
  }

  await prisma.event.createMany({ data: events, skipDuplicates: true });
  console.log(`✅ Seeded ${events.length} sample events`);

  console.log('\n🎉 Database seeded successfully!');
  await prisma.$disconnect();
}

seed().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
