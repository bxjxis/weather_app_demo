import { Request, Response } from 'express';
import { buildError } from '../utils/responseBuilder';

export function notFound(req: Request, res: Response): void {
  res.status(404).json(
    buildError('NOT_FOUND', `Route ${req.method} ${req.path} not found`, undefined, req.id),
  );
}
