import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, sendError } from '../utils/api-response';
import { env } from '../config/environment';

export const errorHandler = (
  err: Error | AppError | ZodError,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  // 1. Zod Validation Error
  if (err instanceof ZodError) {
    const details: Record<string, string[]> = {};
    err.errors.forEach((issue) => {
      const field = issue.path.join('.') || 'field';
      if (!details[field]) {
        details[field] = [];
      }
      details[field].push(issue.message);
    });

    sendError(res, 'Validation failed', 400, 'VALIDATION_ERROR', details);
    return;
  }

  // 2. Custom Application Operational Error
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.code, err.details);
    return;
  }

  // 3. JSON Parsing Syntax Error
  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    sendError(res, 'Malformed JSON payload in request body', 400, 'INVALID_JSON');
    return;
  }

  // 4. Unexpected Server Error
  console.error('💥 Unhandled Exception:', err);

  const message = env.NODE_ENV === 'production' 
    ? 'An unexpected internal server error occurred' 
    : err.message || 'Internal Server Error';

  sendError(res, message, 500, 'INTERNAL_SERVER_ERROR');
};
