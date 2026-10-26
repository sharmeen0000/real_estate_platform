import { Request, Response, NextFunction, CookieOptions } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/environment';
import { prisma } from '../config/database';
import { sendSuccess, sendError } from '../utils/api-response';

export const REFRESH_COOKIE_NAME = 'refreshToken';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

// Pre-computed dummy bcrypt hash (cost factor 10) to equalize response time and prevent timing attacks
const DUMMY_HASH = '$2a$10$wTf3r9c5kX6m8l5p2z9u0e7y4r1w8q5t2u9i6o3p0a7s4d1f8g5h2';

/**
 * Hash a raw refresh token using SHA-256 for secure database storage.
 * The raw token is never persisted in MySQL.
 */
export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generate a cryptographically random raw refresh token string (40 bytes hex = 80 chars).
 */
export const generateRawRefreshToken = (): string => {
  return crypto.randomBytes(40).toString('hex');
};

/**
 * Helper to build standard HTTP-only cookie options.
 * Path is restricted to /api/v1/auth to prevent leaking refresh tokens to unrelated endpoints.
 */
export const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: REFRESH_COOKIE_PATH,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
});

/**
 * Helper to build matching cookie options for clearing cookies on logout or rejection.
 */
export const getClearCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: REFRESH_COOKIE_PATH,
});

/**
 * Generate a short-lived access JWT (15 minutes).
 */
const generateAccessToken = (user: { id: string; email: string; role: Role }): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenType: 'access',
    },
    env.JWT_SECRET,
    options
  );
};

/**
 * POST /api/v1/auth/login
 * Authenticates user credentials, generates a secure refresh session,
 * stores the SHA-256 hash in MySQL, sets the HTTP-only cookie, and returns the access token.
 */
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // Constant-time check: compare password against actual hash if user found, or DUMMY_HASH if not
    const targetHash = user ? user.passwordHash : DUMMY_HASH;
    const isMatch = await bcrypt.compare(password, targetHash);

    if (!user || !isMatch) {
      sendError(res, 'Invalid email or password', 401, 'INVALID_CREDENTIALS');
      return;
    }

    if (!user.isActive) {
      sendError(res, 'Account is inactive. Please contact an administrator.', 403, 'ACCOUNT_INACTIVE');
      return;
    }

    // 1. Generate access token
    const accessToken = generateAccessToken(user);

    // 2. Generate cryptographically random refresh token & its one-way SHA-256 hash
    const rawRefreshToken = generateRawRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const familyId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // 3. Persist session record in database (never storing raw token in MySQL)
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        familyId,
        expiresAt,
        isRevoked: false,
      },
    });

    // 4. Set HTTP-only cookie with raw token
    res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, getRefreshCookieOptions());

    sendSuccess(
      res,
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
        accessToken,
      },
      'Authentication successful',
      200
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/auth/refresh
 * Validates the refresh token against the database session, rotates the token atomically,
 * detects reuse attempts, and issues a new access token and rotated refresh cookie.
 */
export const refreshTokenHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      sendError(res, 'Refresh token required', 401, 'UNAUTHORIZED');
      return;
    }

    const tokenHash = hashToken(rawRefreshToken);

    // Execute atomic rotation inside an ACID transaction
    const result = await prisma.$transaction(async (tx) => {
      // Find the session record by tokenHash
      const session = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (!session) {
        return { status: 'NOT_FOUND' as const };
      }

      // REUSE DETECTION:
      // If an already revoked token is presented, this indicates an intercepted or stolen token!
      if (session.isRevoked) {
        // Invalidate the entire rotation family to protect the user's account
        await tx.refreshToken.updateMany({
          where: { familyId: session.familyId },
          data: { isRevoked: true },
        });
        return { status: 'REUSE_DETECTED' as const };
      }

      // Check expiration
      if (session.expiresAt < new Date()) {
        return { status: 'EXPIRED' as const };
      }

      // Check active user status
      if (!session.user || !session.user.isActive) {
        return { status: 'INACTIVE_USER' as const };
      }

      // ATOMIC ROTATION with conditional update:
      // Revoke the old token ONLY IF isRevoked is currently false.
      // If another concurrent request already rotated it, updateResult.count will be 0.
      const updateResult = await tx.refreshToken.updateMany({
        where: {
          id: session.id,
          isRevoked: false,
        },
        data: {
          isRevoked: true,
        },
      });

      if (updateResult.count === 0) {
        // Race condition: concurrent attempt detected on the same token!
        await tx.refreshToken.updateMany({
          where: { familyId: session.familyId },
          data: { isRevoked: true },
        });
        return { status: 'CONCURRENT_CONFLICT' as const };
      }

      // Generate new rotated token in the same session family
      const newRawToken = generateRawRefreshToken();
      const newTokenHash = hashToken(newRawToken);
      const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await tx.refreshToken.create({
        data: {
          userId: session.userId,
          tokenHash: newTokenHash,
          familyId: session.familyId,
          expiresAt: newExpiresAt,
          isRevoked: false,
        },
      });

      const newAccessToken = generateAccessToken(session.user);

      return {
        status: 'SUCCESS' as const,
        newRawToken,
        newAccessToken,
      };
    });

    if (result.status === 'NOT_FOUND') {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      sendError(res, 'Invalid refresh token', 401, 'UNAUTHORIZED');
      return;
    }

    if (result.status === 'EXPIRED') {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      sendError(res, 'Refresh token has expired', 401, 'TOKEN_EXPIRED');
      return;
    }

    if (result.status === 'INACTIVE_USER') {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      sendError(res, 'User session invalid or inactive', 401, 'UNAUTHORIZED');
      return;
    }

    if (result.status === 'REUSE_DETECTED' || result.status === 'CONCURRENT_CONFLICT') {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      sendError(
        res,
        'Suspicious session activity detected. Please log in again.',
        401,
        'SESSION_REVOKED'
      );
      return;
    }

    // Set rotated refresh cookie with new raw token
    res.cookie(REFRESH_COOKIE_NAME, result.newRawToken, getRefreshCookieOptions());

    sendSuccess(
      res,
      {
        accessToken: result.newAccessToken,
      },
      'Token refreshed successfully',
      200
    );
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/auth/logout
 * Revokes only the session identified by the supplied refresh cookie,
 * leaving other active sessions (e.g. other devices) untouched, and clears the cookie.
 */
export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (rawRefreshToken && typeof rawRefreshToken === 'string') {
      const tokenHash = hashToken(rawRefreshToken);
      // Revoke only this specific session
      await prisma.refreshToken.updateMany({
        where: { tokenHash, isRevoked: false },
        data: { isRevoked: true },
      });
    }

    // Clear the HTTP-only cookie with matching path
    res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());

    sendSuccess(res, null, 'Logged out successfully', 200);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/auth/me
 * Returns current authenticated user profile using req.user populated by requireAuth.
 */
export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = req.user;
    if (!user) {
      sendError(res, 'Authentication required', 401, 'UNAUTHORIZED');
      return;
    }

    sendSuccess(
      res,
      {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
      },
      'User profile retrieved successfully',
      200
    );
  } catch (err) {
    next(err);
  }
};
