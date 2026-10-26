import { Request, Response, NextFunction } from 'express';
import jwt, { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/environment';
import { prisma } from '../config/database';
import { sendError } from '../utils/api-response';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  phone: string | null;
  avatarUrl: string | null;
  isActive: boolean;
}

export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: Role;
  tokenType: 'access';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Middleware to require and verify a valid access token in Authorization header.
 * Attaches the authenticated user to req.user.
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Authentication token required', 401, 'UNAUTHORIZED');
      return;
    }

    const token = authHeader.substring(7).trim();
    if (!token) {
      sendError(res, 'Authentication token required', 401, 'UNAUTHORIZED');
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;

    if (decoded.tokenType !== 'access') {
      sendError(res, 'Invalid token purpose', 401, 'UNAUTHORIZED');
      return;
    }

    if (!decoded.userId || typeof decoded.userId !== 'string') {
      sendError(res, 'Invalid token payload', 401, 'UNAUTHORIZED');
      return;
    }


    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        phone: true,
        avatarUrl: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      sendError(res, 'User session invalid or inactive', 401, 'UNAUTHORIZED');
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      sendError(res, 'Access token has expired', 401, 'TOKEN_EXPIRED');
      return;
    }
    if (err instanceof JsonWebTokenError) {
      sendError(res, 'Invalid access token', 401, 'UNAUTHORIZED');
      return;
    }
    next(err);
  }
};

/**
 * Role-based access control middleware.
 * Verifies that the authenticated user possesses one of the allowed roles.
 */
export const requireRole = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Authentication required', 401, 'UNAUTHORIZED');
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(
        res,
        'You do not have permission to perform this action',
        403,
        'FORBIDDEN'
      );
      return;
    }

    next();
  };
};
