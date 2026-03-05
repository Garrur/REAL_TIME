import 'dotenv/config';
import http from 'http';
import { createApp } from './app.js';
import { initSocketServer } from './websocket/socketServer.js';
import { startAggregationWorker } from './workers/aggregationWorker.js';
import logger from './utils/logger.js';
import prisma from './config/prisma.js';

const PORT = parseInt(process.env.PORT) || 4000;

async function bootstrap() {
  // ── Verify DB Connection ──────────────────────────────────────────────────
  try {
    await prisma.$queryRaw`SELECT 1`;
    logger.info('Database connection established');
  } catch (err) {
    logger.fatal({ msg: 'Database connection failed', err: err.message });
    process.exit(1);
  }

  // ── Create HTTP + Express App ─────────────────────────────────────────────
  const app = createApp();
  const httpServer = http.createServer(app);

  // ── Attach Socket.io ──────────────────────────────────────────────────────
  initSocketServer(httpServer);

  // ── Start Background Workers ──────────────────────────────────────────────
  startAggregationWorker();

  // ── Listen ────────────────────────────────────────────────────────────────
  httpServer.listen(PORT, () => {
    logger.info(`Server running on http://localhost:${PORT}`);
    logger.info(`WebSocket ready on ws://localhost:${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  // ── Graceful Shutdown ─────────────────────────────────────────────────────
  const shutdown = async (signal) => {
    logger.info(`${signal} received — shutting down gracefully`);
    httpServer.close(async () => {
      await prisma.$disconnect();
      logger.info('Server closed');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000); // force kill after 10s
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error({ msg: 'Unhandled rejection', reason });
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ msg: 'Uncaught exception', err: err.message });
    process.exit(1);
  });
}

bootstrap();
