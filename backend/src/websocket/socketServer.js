import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import logger from '../utils/logger.js';
import { getRedisClient } from '../config/redis.js';

let io = null;

export function initSocketServer(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  // Auth middleware for socket connections
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    logger.info({ msg: 'WS client connected', userId: user.sub, role: user.role });

    // Join tenant-specific room and admin room if super admin
    if (user.tenantId) {
      socket.join(`tenant:${user.tenantId}`);
    }
    if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
      socket.join('admin');
    }

    // Track active sessions in Redis
    trackPresence(user.tenantId, socket.id, true);

    // Client-side room subscription
    socket.on('subscribe:tenant', (tenantId) => {
      if (user.role === 'SUPER_ADMIN' || user.tenantId === tenantId) {
        socket.join(`tenant:${tenantId}`);
      }
    });

    socket.on('disconnect', () => {
      logger.info({ msg: 'WS client disconnected', userId: user.sub });
      trackPresence(user.tenantId, socket.id, false);
    });
  });

  logger.info('Socket.io server initialized');
  return io;
}

export function getIo() {
  return io;
}

// Active presence tracking
async function trackPresence(tenantId, socketId, online) {
  if (!tenantId) return;
  try {
    const redis = getRedisClient();
    const key = `presence:${tenantId}`;
    if (online) {
      await redis.sadd(key, socketId);
      await redis.expire(key, 300);
    } else {
      await redis.srem(key, socketId);
    }
  } catch (_) {}
}

export async function getActiveUsers(tenantId) {
  try {
    const redis = getRedisClient();
    const members = await redis.smembers(`presence:${tenantId}`);
    return members?.length || 0;
  } catch {
    return 0;
  }
}
