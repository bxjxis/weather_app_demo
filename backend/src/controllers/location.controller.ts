import { Request, Response, NextFunction } from 'express';
import { searchAndResolveLocation, getLocationById } from '../services/location.service';
import { buildSuccess } from '../utils/responseBuilder';
import { SearchLocationInput } from '../validators/location.validator';

export const locationController = {
  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query as unknown as SearchLocationInput;
      const results = await searchAndResolveLocation(q.q, q.limit);
      res.json(buildSuccess({ results }, req.id));
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const location = await getLocationById(req.params['id']!);
      res.json(buildSuccess(location, req.id));
    } catch (err) {
      next(err);
    }
  },
};
