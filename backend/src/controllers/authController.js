import { asyncHandler } from '../middleware/errorHandler.js';
import { authService } from '../services/authService.js';

// POST /api/v1/auth/register
export const register = asyncHandler(async (req, res) => {
  const { email, password, role, tenantId } = req.body;
  const user = await authService.register({ email, password, role, tenantId });
  res.status(201).json({ success: true, data: user });
});

// POST /api/v1/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  res.json({ success: true, data: result });
});

// GET /api/v1/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user });
});
