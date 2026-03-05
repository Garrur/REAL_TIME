import { Router } from 'express';
import { getTenants, createTenant } from '../controllers/metricsController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// Public: allow register page to fetch org list without a token
router.get('/public', getTenants);

router.use(authenticate);
router.get('/',  requireRole('SUPER_ADMIN', 'ADMIN'), getTenants);
router.post('/', requireRole('SUPER_ADMIN', 'ADMIN'), createTenant);

export default router;
