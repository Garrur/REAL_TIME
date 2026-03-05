import { Router } from 'express';
import { createApiKey, listApiKeys, revokeApiKey } from '../controllers/apiKeyController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.post('/',        requireRole('SUPER_ADMIN', 'ADMIN'), createApiKey);
router.get('/',         requireRole('SUPER_ADMIN', 'ADMIN'), listApiKeys);
router.delete('/:id',   requireRole('SUPER_ADMIN', 'ADMIN'), revokeApiKey);

export default router;
