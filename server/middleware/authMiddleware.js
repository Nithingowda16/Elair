import { parseCookies, SESSION_COOKIE_NAME } from '../utils/authToken.js';
import { findUserBySessionToken } from '../services/userStoreService.js';
import { AppError } from '../utils/appError.js';

export function extractTokenFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return next(new AppError('Please sign in to continue.', 401, 'UNAUTHORIZED', false));
    }
    const user = await findUserBySessionToken(token);
    if (!user) {
      return next(new AppError('Your session has expired. Please sign in again.', 401, 'UNAUTHORIZED', false));
    }
    req.user = user;
    req.sessionToken = token;
    return next();
  } catch (err) {
    return next(err);
  }
}
