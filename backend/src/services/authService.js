import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepo } from '../repositories/tenantRepo.js';
import { AppError } from '../middleware/errorHandler.js';

export const authService = {
  async register({ email, password, role = 'VIEWER', tenantId }) {
    const existing = await userRepo.findByEmail(email);
    if (existing) throw new AppError('Email already registered', 409);

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await userRepo.create({ email, passwordHash, role, tenantId });

    return { id: user.id, email: user.email, role: user.role };
  },

  async login({ email, password }) {
    const user = await userRepo.findByEmail(email);
    if (!user) throw new AppError('Invalid credentials', 401);

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AppError('Invalid credentials', 401);

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role, tenantId: user.tenantId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return {
      token,
      user: { id: user.id, email: user.email, role: user.role, tenantId: user.tenantId },
    };
  },
};
