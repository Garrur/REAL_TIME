import { Router } from 'express';
import { ingestEvent, listEvents, topEventTypes } from '../controllers/eventsController.js';
import { apiKeyAuth } from '../middleware/apiKey.js';
import { authenticate } from '../middleware/auth.js';
import { tenantRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public event ingestion — uses API key auth + rate limiter
router.post('/', apiKeyAuth, tenantRateLimiter(), ingestEvent);

// Authenticated read endpoints
router.get('/', authenticate, listEvents);
router.get('/top-types', authenticate, topEventTypes);

export default router;
