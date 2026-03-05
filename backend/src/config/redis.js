import { Redis } from '@upstash/redis';

let redisClient = null;

export function getRedisClient() {
  if (!redisClient) {
    redisClient = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return redisClient;
}

export async function healthCheck() {
  try {
    const client = getRedisClient();
    await client.ping();
    return { status: 'healthy', latencyMs: null };
  } catch (err) {
    return { status: 'unhealthy', error: err.message };
  }
}

export default getRedisClient;
