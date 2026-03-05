import { asyncHandler } from '../middleware/errorHandler.js';
import { apiKeyRepo } from '../repositories/tenantRepo.js';
import { AppError } from '../middleware/errorHandler.js';

// POST /api/v1/api-keys
export const createApiKey = asyncHandler(async (req, res) => {
  // SUPER_ADMIN can create keys for any tenant by passing tenant_id in body
  const tenantId = req.body.tenant_id || req.user.tenantId;
  if (!tenantId) throw new AppError('tenant_id is required — specify which tenant this key belongs to', 400);

  const { label, rate_limit } = req.body;
  const result = await apiKeyRepo.create(tenantId, label, rate_limit);

  res.status(201).json({
    success: true,
    message: 'Save this key — it will not be shown again.',
    data: result,
  });
});

// GET /api/v1/api-keys
export const listApiKeys = asyncHandler(async (req, res) => {
  // SUPER_ADMIN sees all keys; others see only their tenant
  const tenantId = req.user.role === 'SUPER_ADMIN' ? (req.query.tenant_id || null) : req.user.tenantId;
  const data = await apiKeyRepo.list(tenantId);
  res.json({ success: true, data });
});

// DELETE /api/v1/api-keys/:id
export const revokeApiKey = asyncHandler(async (req, res) => {
  // SUPER_ADMIN can revoke any key (null tenantId = no tenant filter)
  const tenantId = req.user.role === 'SUPER_ADMIN' ? undefined : req.user.tenantId;
  await apiKeyRepo.revoke(req.params.id, tenantId);
  res.json({ success: true, message: 'API key revoked' });
});
