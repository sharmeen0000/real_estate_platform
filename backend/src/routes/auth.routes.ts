import { Router } from 'express';
import {
  login,
  refreshTokenHandler,
  logout,
  getMe,
} from '../controllers/auth.controller';
import { validateBody } from '../middleware/validate.middleware';
import { loginSchema } from '../validators/auth.validator';
import { loginRateLimiter } from '../middleware/rate-limit.middleware';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// POST /api/v1/auth/login - Rate limited to 5 attempts / 15 min per IP
router.post('/login', loginRateLimiter, validateBody(loginSchema), login);

// POST /api/v1/auth/refresh - Validates HTTP-only cookie and issues fresh access token
router.post('/refresh', refreshTokenHandler);

// POST /api/v1/auth/logout - Clears HTTP-only refresh cookie
router.post('/logout', logout);

// GET /api/v1/auth/me - Requires active JWT access token
router.get('/me', requireAuth, getMe);

export const authRoutes = router;

