import { Router } from 'express';
import { weatherRouter } from './weather.routes';
import { locationRouter } from './location.routes';
import { mapsRouter } from './maps.routes';
import { youtubeRouter } from './youtube.routes';
import { infoRouter } from './info.routes';

export const router = Router();

router.use('/weather', weatherRouter);
router.use('/location', locationRouter);
router.use('/maps', mapsRouter);
router.use('/youtube', youtubeRouter);
router.use('/info', infoRouter);
