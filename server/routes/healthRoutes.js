import { Router } from 'express';
import { isDatabaseConfigured } from '../db/neonDb.js';

const router = Router();

function isPlaceholder(val, placeholder) {
  return !val || val.trim().length <= 8 || val.includes(placeholder);
}

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Elair API',
    timestamp: new Date().toISOString(),
    integrations: {
      databaseConfigured: isDatabaseConfigured(),
      weatherApiConfigured:
        !isPlaceholder(process.env.WEATHER_API_KEY, 'your_weatherapi_key_here') ||
        !isPlaceholder(process.env.OPENWEATHER_API_KEY, 'your_openweather_key_here'),
      geminiConfigured: !isPlaceholder(process.env.GEMINI_API_KEY, 'your_gemini_api_key_here'),
    },
  });
});

export default router;
