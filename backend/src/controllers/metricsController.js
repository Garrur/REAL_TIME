import { asyncHandler } from '../middleware/errorHandler.js';
import { aggregationService } from '../services/aggregationService.js';
import { alertService } from '../services/alertService.js';
import { tenantRepo } from '../repositories/tenantRepo.js';
import { stringify } from 'csv-stringify/sync';
import prisma from '../config/prisma.js';

// GET /api/v1/metrics
export const getMetrics = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId || req.query.tenant_id;
  const { window = '1h', start_date, end_date } = req.query;
  const now = new Date();
  const start = start_date ? new Date(start_date) : new Date(now - 24 * 3600 * 1000);
  const end   = end_date   ? new Date(end_date)   : now;
  const data  = await aggregationService.getMetrics(tenantId, window, start, end);
  res.json({ success: true, data });
});

// GET /api/v1/metrics/comparison  (admin only)
export const getTenantComparison = asyncHandler(async (req, res) => {
  const { window = '1h', start_date, end_date } = req.query;
  const now   = new Date();
  const start = start_date ? new Date(start_date) : new Date(now - 24 * 3600 * 1000);
  const end   = end_date   ? new Date(end_date)   : now;
  const data  = await aggregationService.getAllTenantsComparison(window, start, end);
  res.json({ success: true, data });
});

// GET /api/v1/metrics/export  — CSV download
export const exportMetricsCSV = asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId || req.query.tenant_id;
  const { window = '1h', start_date, end_date } = req.query;
  const now   = new Date();
  const start = start_date ? new Date(start_date) : new Date(now - 24 * 3600 * 1000);
  const end   = end_date   ? new Date(end_date)   : now;
  const rows  = await aggregationService.getMetrics(tenantId, window, start, end);

  const csv = stringify(rows, {
    header: true,
    columns: ['window', 'metricType', 'value', 'periodStart', 'periodEnd'],
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="metrics_${tenantId}_${window}.csv"`);
  res.send(csv);
});

// GET /api/v1/metrics/alerts
export const getAlerts = asyncHandler(async (req, res) => {
  const data = await alertService.getRecentAlerts(30);
  res.json({ success: true, data });
});

// GET /api/v1/tenants  — admin: all tenants
export const getTenants = asyncHandler(async (req, res) => {
  const data = await tenantRepo.findAll();
  res.json({ success: true, data });
});

// POST /api/v1/tenants  — admin: create tenant
export const createTenant = asyncHandler(async (req, res) => {
  const { name, plan } = req.body;
  const tenant = await tenantRepo.create({ name, plan });
  res.status(201).json({ success: true, data: tenant });
});
