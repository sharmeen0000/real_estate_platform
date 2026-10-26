import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { sendError } from '../utils/api-response';

import { env } from '../config/environment';

/**
 * IP-based rate limiter for administrative login endpoint.
 * Restricts requests to 5 attempts per 15 minutes per IP to mitigate brute-force and credential stuffing.
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // Limit each IP to 5 login requests per windowMs
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    // Only in non-production environments allow test client isolation via header
    if (env.NODE_ENV !== 'production') {
      const testIp = req.headers['x-test-client-ip'];
      if (typeof testIp === 'string' && testIp.trim()) {
        return testIp.trim();
      }
    }
    return req.ip || req.socket.remoteAddress || '127.0.0.1';
  },

  handler: (_req: Request, res: Response) => {
    sendError(
      res,
      'Too many authentication attempts. Please try again after 15 minutes.',
      429,
      'RATE_LIMIT_EXCEEDED'
    );
  },
});
