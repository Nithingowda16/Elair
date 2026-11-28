import { AppError } from '../utils/appError.js';

export function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid query parameters.';
      return next(new AppError(msg, 400, 'VALIDATION_ERROR', false));
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Invalid request payload.';
      return next(new AppError(msg, 400, 'VALIDATION_ERROR', false));
    }
    req.validatedBody = parsed.data;
    return next();
  };
}
