import { Router } from 'express';
import {
  clearDataController,
  loginController,
  logoutController,
  meController,
  registerController,
  updateAccountController,
  updatePreferencesController,
} from '../controllers/authController.js';
import { extractTokenFromRequest, requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateRequest.js';
import {
  loginSchema,
  registerSchema,
  updateAccountSchema,
  updatePreferencesSchema,
} from '../validators/authSchemas.js';

const router = Router();

router.post('/register', validateBody(registerSchema), registerController);
router.post('/login', validateBody(loginSchema), loginController);
router.post(
  '/logout',
  (req, _res, next) => {
    req.sessionToken = extractTokenFromRequest(req);
    next();
  },
  logoutController
);
router.get('/me', requireAuth, meController);
router.put('/preferences', requireAuth, validateBody(updatePreferencesSchema), updatePreferencesController);
router.put('/account', requireAuth, validateBody(updateAccountSchema), updateAccountController);
router.delete('/data', requireAuth, clearDataController);

export default router;
