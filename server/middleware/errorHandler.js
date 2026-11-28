import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(_req, _res, next) {
  next(new AppError('Requested endpoint was not found.', 404, 'NOT_FOUND', false));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError || err?.isOperational) {
    return res.status(err.statusCode || 400).json({
      error: {
        code: err.code || 'REQUEST_ERROR',
        message: err.message,
        retryable: Boolean(err.retryable),
      },
    });
  }

  logger.error('Unhandled server error', err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred while processing your request. Please try again.',
      retryable: true,
    },
  });
}
