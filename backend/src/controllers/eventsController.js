import { asyncHandler } from '../middleware/errorHandler.js';
import { eventService } from '../services/eventService.js';

// POST /api/v1/events
export const ingestEvent = asyncHandler(async (req, res) => {
  const { tenantId } = req.tenant;
  const result = await eventService.ingest(tenantId, req.body);
  res.status(202).json({ success: true, data: result });
});

// GET /api/v1/events
export const listEvents = asyncHandler(async (req, res) => {
  const { tenantId } = req.tenant || req.user;
  const { cursor, limit = '50', start_date, end_date, event_type } = req.query;
  const result = await eventService.listForTenant(tenantId, {
    cursor,
    limit: Math.min(parseInt(limit), 200),
    startDate: start_date,
    endDate: end_date,
    eventType: event_type,
  });
  res.json({ success: true, data: result });
});

// GET /api/v1/events/top-types
export const topEventTypes = asyncHandler(async (req, res) => {
  const tenantId = req.tenant?.tenantId || req.user?.tenantId;
  const { start_date, end_date } = req.query;
  const now = new Date();
  const start = start_date ? new Date(start_date) : new Date(now - 24 * 3600 * 1000);
  const end = end_date ? new Date(end_date) : now;
  const data = await eventService.getTopEventTypes(tenantId, start, end);
  res.json({ success: true, data });
});
