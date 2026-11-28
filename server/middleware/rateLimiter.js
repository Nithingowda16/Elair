import rateLimit from 'express-rate-limit';

function clientKeyGenerator(req) {
  const nfIp = req.headers['x-nf-client-connection-ip'];
  const xff = req.headers['x-forwarded-for'];
  if (typeof nfIp === 'string' && nfIp.trim()) return nfIp.trim();
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientKeyGenerator,
  validate: { xForwardedForHeader: false, ip: false },
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests right now. Please wait a moment and try again.',
      retryable: true,
    },
  },
});

export const aiEndpointLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientKeyGenerator,
  validate: { xForwardedForHeader: false, ip: false },
  message: {
    error: {
      code: 'AI_RATE_LIMITED',
      message: 'AI request rate limit reached. Please wait briefly before sending another request.',
      retryable: true,
    },
  },
});
