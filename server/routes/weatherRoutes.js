import { Router } from 'express';
import {
  getForecastController,
  getLatestSnapshotController,
  searchLocationsController,
} from '../controllers/weatherController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateQuery } from '../middleware/validateRequest.js';
import { forecastQuerySchema, locationSearchQuerySchema } from '../validators/weatherSchemas.js';

const router = Router();

router.use(requireAuth);
router.get('/search', validateQuery(locationSearchQuerySchema), searchLocationsController);
router.get('/forecast', validateQuery(forecastQuerySchema), getForecastController);
router.get('/latest', getLatestSnapshotController);

export default router;
