import { Router } from 'express';
import { infoController } from '../controllers/info.controller';

const router = Router();

router.get('/', infoController.getAll);

export { router as infoRouter };
