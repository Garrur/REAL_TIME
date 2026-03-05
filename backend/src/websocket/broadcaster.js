import { getIo } from './socketServer.js';
import logger from '../utils/logger.js';

/**
 * Broadcast an event to a tenant room or the admin room.
 * @param {string} room - tenant ID, or 'admin' for system-wide
 * @param {string} event - socket event name
 * @param {object} data  - payload
 */
export function broadcast(room, event, data) {
  try {
    const io = getIo();
    if (!io) return;
    const target = room === 'admin' ? 'admin' : `tenant:${room}`;
    io.to(target).emit(event, data);
  } catch (err) {
    logger.warn({ msg: 'Broadcast failed', event, err: err.message });
  }
}

export function broadcastAll(event, data) {
  try {
    const io = getIo();
    if (!io) return;
    io.emit(event, data);
  } catch (err) {
    logger.warn({ msg: 'BroadcastAll failed', event, err: err.message });
  }
}
