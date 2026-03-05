import { v4 as uuidv4 } from 'uuid';

// Run this script from the `backend` folder or via `npm run traffic`
// It will continuously send events to the local API using the seeded API keys.

const API_URL = 'http://localhost:4000/api/v1/events/ingest';
const KEYS = [
  'ak_live_acme_e99b0c2a559d4c7b8c32', // Sample format, we need to grab the real keys from the DB
  'ak_live_beta_c2b0c2a559d4c7b8c321'
];

// But since the seed script generates random UUID keys every time, 
// let's just query the DB directly to get the active keys, OR we can generate events via Prisma directly.
// Generating via API is better to test the whole pipeline (Redis rate limiter, WS, etc)

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function runTrafficGenerator() {
  console.log('🚗 Starting Live Traffic Generator...');
  
  // Get all active keys
  const apiKeys = await prisma.apiKey.findMany({ where: { isActive: true } });
  
  if (apiKeys.length === 0) {
    console.error('❌ No API keys found in the database. Please run the seed script first.');
    process.exit(1);
  }
  
  // Since we only have the raw hash in the DB, and the raw key was only shown once... wait.
  // The seed script used `crypto.createHash` but we don't have the original raw key to send in the `x-api-key` header!
  // Ah, `rawKey` was dynamically generated in seed.js but NOT saved anywhere but console.log.
  // Let's create a NEW key specifically for this traffic generator, print it, and use it.

  // Let's just bypass the API and write directly to the DB for the simulator, 
  // or generate a new key and use it to hit the API. Yes, hitting the API is better.
  
  const tenant = await prisma.tenant.findFirst();
  
  // Create a predictable key for testing
  const rawKey = `ak_live_traffic_${uuidv4().replace(/-/g, '')}`;
  const crypto = await import('crypto');
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
  
  await prisma.apiKey.create({
    data: {
      tenantId: tenant.id,
      keyHash: keyHash,
      keyPrefix: rawKey.slice(0, 16),
      label: 'Traffic Simulator Key',
      rateLimit: 10000,
    }
  });

  const eventTypes = ['page_view', 'button_click', 'api_call', 'user_signup', 'payment_success', 'error_500'];
  const userIds = Array.from({ length: 50 }, (_, i) => `user_${i}`);

  console.log(`✅ Ready! Simulating 2-10 events per second...`);

  setInterval(async () => {
    // Determine random number of events this tick
    const count = Math.floor(Math.random() * 5) + 1;
    
    for (let i = 0; i < count; i++) {
        const payload = {
        userId: userIds[Math.floor(Math.random() * userIds.length)],
        eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
        metadata: { source: 'traffic_simulator', browser: 'Chrome' },
        timestamp: new Date().toISOString()
        };

        try {
        await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': rawKey },
            body: JSON.stringify(payload)
        });
        } catch (err) {
        console.error('Failed to send event:', err.message);
        }
    }
    
    process.stdout.write('.');
  }, 1000);
}

runTrafficGenerator().catch(console.error);
