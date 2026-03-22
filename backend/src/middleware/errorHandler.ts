import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, ValidationError } from '../types/errors';
import { buildError } from '../utils/responseBuilder';
import { logger } from '../config/logger';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    const ve = new ValidationError(err.errors);
    res.status(400).json(buildError(ve.code, ve.message, ve.details, req.id));
    return;
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(err.message, { code: err.code, requestId: req.id, stack: err.stack });
    }
    res.status(err.statusCode).json(buildError(err.code, err.message, err.details, req.id));
    return;
  }

  logger.error('Unhandled error', { message: err.message, stack: err.stack, requestId: req.id });
  res.status(500).json(
    buildError(
      'INTERNAL_ERROR',
      process.env['NODE_ENV'] === 'production' ? 'Internal server error' : err.message,
      undefined,
      req.id,
    ),
  );
}
