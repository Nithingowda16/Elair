function redactSecrets(text) {
  return String(text)
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(AIza[0-9A-Za-z_-]{20,})/g, '[REDACTED_KEY]');
}

export const logger = {
  info(message, meta = undefined) {
    const safeMsg = redactSecrets(message);
    if (meta) {
      console.log(`[INFO] ${new Date().toISOString()} ${safeMsg}`, meta);
    } else {
      console.log(`[INFO] ${new Date().toISOString()} ${safeMsg}`);
    }
  },
  warn(message, meta = undefined) {
    const safeMsg = redactSecrets(message);
    if (meta) {
      console.warn(`[WARN] ${new Date().toISOString()} ${safeMsg}`, meta);
    } else {
      console.warn(`[WARN] ${new Date().toISOString()} ${safeMsg}`);
    }
  },
  error(message, err = undefined) {
    const safeMsg = redactSecrets(message);
    const errMsg = err instanceof Error ? redactSecrets(err.message) : err ? redactSecrets(String(err)) : '';
    console.error(`[ERROR] ${new Date().toISOString()} ${safeMsg}${errMsg ? ` — ${errMsg}` : ''}`);
  },
};
