import { Router } from 'express';
import { weatherController } from '../controllers/weather.controller';
import { validate } from '../middleware/validate';
import { weatherCreateLimiter } from '../middleware/rateLimiter';
import {
  CreateWeatherSchema,
  UpdateNotesSchema,
  ListWeatherSchema,
  ListSessionsSchema,
} from '../validators/weather.validator';
import { ExportSchema } from '../validators/export.validator';

const router = Router();

// IMPORTANT: specific static paths must come before param paths
router.get('/export', validate({ query: ExportSchema }), weatherController.export);
router.get('/sessions', validate({ query: ListSessionsSchema }), weatherController.listSessions);
router.get('/sessions/:sessionId', weatherController.getSession);
// TODO(auth): no ownership check — add authentication middleware before production
// to prevent IDOR (caller can delete any session/record by guessing its UUID).
router.delete('/sessions/:sessionId', weatherController.deleteSession);

// POST /weather may trigger up to 30 OWM calls + 1 AI call — use stricter limiter
router.post('/', weatherCreateLimiter, validate({ body: CreateWeatherSchema }), weatherController.create);
router.get('/', validate({ query: ListWeatherSchema }), weatherController.list);
router.get('/:id', weatherController.getOne);
router.patch('/:id/notes', validate({ body: UpdateNotesSchema }), weatherController.updateNotes);
router.delete('/:id', weatherController.deleteOne);

export { router as weatherRouter };
