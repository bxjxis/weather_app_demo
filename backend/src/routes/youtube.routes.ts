import { Router } from 'express';
import { youtubeController } from '../controllers/youtube.controller';
import { validate } from '../middleware/validate';
import { YouTubeSearchSchema } from '../validators/youtube.validator';

const router = Router();

router.get('/search', validate({ query: YouTubeSearchSchema }), youtubeController.search);

export { router as youtubeRouter };
