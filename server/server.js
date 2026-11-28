import 'dotenv/config';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

const PORT = Number.parseInt(process.env.PORT || '5000', 10);
const app = createApp();

app.listen(PORT, () => {
  logger.info(`Elair server listening on port ${PORT}`);
});
