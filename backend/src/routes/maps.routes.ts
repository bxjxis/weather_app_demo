import { Router } from 'express';
import { mapsController } from '../controllers/maps.controller';
import { validate } from '../middleware/validate';
import { MapsEmbedSchema } from '../validators/export.validator';

const router = Router();

router.get('/embed', validate({ query: MapsEmbedSchema }), mapsController.embed);

export { router as mapsRouter };
