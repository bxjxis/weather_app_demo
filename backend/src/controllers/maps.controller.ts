import { Request, Response, NextFunction } from 'express';
import { getMapsEmbed } from '../services/maps.service';
import { buildSuccess } from '../utils/responseBuilder';
import { MapsEmbedInput } from '../validators/export.validator';

export const mapsController = {
  async embed(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query as unknown as MapsEmbedInput;
      const result = await getMapsEmbed({
        locationId: q.locationId,
        lat: q.lat,
        lng: q.lng,
        zoom: q.zoom,
        mapType: q.mapType,
      });
      res.json(buildSuccess(result, req.id));
    } catch (err) {
      next(err);
    }
  },
};
