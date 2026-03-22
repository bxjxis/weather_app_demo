import { Request, Response, NextFunction } from 'express';
import { TemperatureUnit, WeatherDataSource } from '@prisma/client';
import { createWeatherSession } from '../services/weather.service';
import { exportWeatherData } from '../services/export.service';
import {
  listSessions,
  findSessionById,
  softDeleteSession,
} from '../repositories/weatherQuery.repository';
import {
  listRecords,
  findRecordById,
  updateRecordNotes,
  softDeleteRecord,
} from '../repositories/weather.repository';
import { buildSuccess, buildPaginated } from '../utils/responseBuilder';
import { SessionNotFoundError, WeatherRecordNotFoundError } from '../types/errors';
import {
  CreateWeatherInput,
  UpdateNotesInput,
  ListWeatherInput,
  ListSessionsInput,
} from '../validators/weather.validator';

export const weatherController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateWeatherInput;
      const session = await createWeatherSession({
        locationId: body.locationId,
        lat: body.lat,
        lon: body.lon,
        startDate: body.startDate,
        endDate: body.endDate,
        temperatureUnit: body.temperatureUnit as TemperatureUnit,
      });
      res.status(201).json(
        buildSuccess(
          {
            session: {
              id: session.id,
              locationId: session.locationId,
              // Include full location so the frontend can use session.location.id
              // for MapView/YouTubePanel even after a coordinate-based search.
              location: session.location,
              startDate: session.startDate,
              endDate: session.endDate,
              temperatureUnit: session.temperatureUnit,
              aiSummary: session.aiSummary,
              aiSummaryStatus: session.aiSummary ? 'ready' : 'pending',
              createdAt: session.createdAt,
            },
            records: session.records,
            recordCount: session.records.length,
          },
          req.id,
        ),
      );
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query as unknown as ListWeatherInput;
      const { items, total } = await listRecords({
        locationId: q.locationId,
        sessionId: q.sessionId,
        dataSource: q.dataSource as WeatherDataSource | undefined,
        dateFrom: q.dateFrom ? new Date(q.dateFrom) : undefined,
        dateTo: q.dateTo ? new Date(q.dateTo) : undefined,
        page: q.page,
        limit: q.limit,
        sortBy: q.sortBy,
        sortOrder: q.sortOrder,
      });
      res.json(
        buildPaginated(items, {
          total,
          page: q.page,
          limit: q.limit,
          totalPages: Math.ceil(total / q.limit),
        }, req.id),
      );
    } catch (err) {
      next(err);
    }
  },

  async listSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query as unknown as ListSessionsInput;
      const { items, total } = await listSessions({
        locationId: q.locationId,
        page: q.page,
        limit: q.limit,
      });
      res.json(
        buildPaginated(items, {
          total,
          page: q.page,
          limit: q.limit,
          totalPages: Math.ceil(total / q.limit),
        }, req.id),
      );
    } catch (err) {
      next(err);
    }
  },

  async getSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const session = await findSessionById(req.params['sessionId']!);
      if (!session) throw new SessionNotFoundError();
      res.json(buildSuccess(session, req.id));
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const record = await findRecordById(req.params['id']!);
      if (!record) throw new WeatherRecordNotFoundError();
      res.json(buildSuccess(record, req.id));
    } catch (err) {
      next(err);
    }
  },

  async updateNotes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const record = await findRecordById(req.params['id']!);
      if (!record) throw new WeatherRecordNotFoundError();
      const body = req.body as UpdateNotesInput;
      const updated = await updateRecordNotes(req.params['id']!, body.notes ?? '');
      res.json(buildSuccess(updated, req.id));
    } catch (err) {
      next(err);
    }
  },

  async deleteSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const session = await findSessionById(req.params['sessionId']!);
      if (!session) throw new SessionNotFoundError();
      await softDeleteSession(req.params['sessionId']!);
      res.json(buildSuccess({ id: req.params['sessionId'], deletedAt: new Date() }, req.id));
    } catch (err) {
      next(err);
    }
  },

  async deleteOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const record = await findRecordById(req.params['id']!);
      if (!record) throw new WeatherRecordNotFoundError();
      const deleted = await softDeleteRecord(req.params['id']!);
      res.json(buildSuccess({ id: deleted.id, deletedAt: deleted.deletedAt }, req.id));
    } catch (err) {
      next(err);
    }
  },

  async export(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query as any;
      const result = await exportWeatherData({
        format: q.format,
        sessionId: q.sessionId,
        locationId: q.locationId,
        dateFrom: q.dateFrom,
        dateTo: q.dateTo,
        dataSource: q.dataSource,
      });
      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.send(result.content);
    } catch (err) {
      next(err);
    }
  },
};
