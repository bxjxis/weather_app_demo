import { Request, Response, NextFunction } from 'express';
import { searchVideosForLocation } from '../services/youtube.service';
import { buildSuccess } from '../utils/responseBuilder';
import { YouTubeSearchInput } from '../validators/youtube.validator';

export const youtubeController = {
  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query as unknown as YouTubeSearchInput;
      const result = await searchVideosForLocation({
        locationId: q.locationId,
        q: q.q,
        maxResults: q.maxResults,
      });
      res.json(buildSuccess(result, req.id));
    } catch (err) {
      next(err);
    }
  },
};
