import { Router } from 'express';
import {
  getMetrics,
  getTenantComparison,
  exportMetricsCSV,
  getAlerts,
  getTenants,
  createTenant,
} from '../controllers/metricsController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// All metrics routes require JWT
router.use(authenticate);

router.get('/',          getMetrics);
router.get('/export',    exportMetricsCSV);
router.get('/alerts',    getAlerts);
router.get('/comparison', requireRole('SUPER_ADMIN', 'ADMIN'), getTenantComparison);

// Tenant management (admin only)
router.get('/tenants',   requireRole('SUPER_ADMIN', 'ADMIN'), getTenants);
router.post('/tenants',  requireRole('SUPER_ADMIN'), createTenant);

export default router;
