import { Router } from 'express';
import { queueStatus, deadLetter } from '../controllers/healthController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireRole('SUPER_ADMIN', 'ADMIN'));
router.get('/status',     queueStatus);
router.get('/dead-letter', deadLetter);

export default router;
