import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

/**
 * Express middleware to validate query parameters against a Zod schema.
 * Replaces req.query with the coerced, validated object on success.
 * Forwards any ZodError to the centralized error handler.
 */
export const validateQuery = (schema: ZodSchema) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = await schema.parseAsync(req.query);
      req.query = parsed as Record<string, any>;
      next();
    } catch (err) {
      next(err);
    }
  };
};

/**
 * Express middleware to validate JSON request bodies against a Zod schema.
 * Replaces req.body with the sanitized and parsed object on success.
 * Forwards any ZodError to the centralized error handler.
 */
export const validateBody = (schema: ZodSchema) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = await schema.parseAsync(req.body);
      req.body = parsed;
      next();
    } catch (err) {
      next(err);
    }
  };
};

