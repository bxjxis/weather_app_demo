import { Router } from 'express';
import { locationController } from '../controllers/location.controller';
import { validate } from '../middleware/validate';
import { SearchLocationSchema } from '../validators/location.validator';

const router = Router();

router.get('/search', validate({ query: SearchLocationSchema }), locationController.search);
router.get('/:id', locationController.getById);

export { router as locationRouter };
