import { Router } from 'express';
import {
  analyzeImpactController,
  askAssistantController,
  generatePlanController,
  getChatHistoryController,
  getLatestImpactController,
  getLatestPlanController,
} from '../controllers/aiController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { aiEndpointLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateRequest.js';
import {
  aiChatRequestSchema,
  aiImpactRequestSchema,
  aiPlanRequestSchema,
} from '../validators/aiSchemas.js';

const router = Router();

router.use(requireAuth);
router.get('/plan/latest', getLatestPlanController);
router.get('/chat/history', getChatHistoryController);
router.get('/impact/latest', getLatestImpactController);

router.use(aiEndpointLimiter);
router.post('/plan', validateBody(aiPlanRequestSchema), generatePlanController);
router.post('/chat', validateBody(aiChatRequestSchema), askAssistantController);
router.post('/impact', validateBody(aiImpactRequestSchema), analyzeImpactController);

export default router;
