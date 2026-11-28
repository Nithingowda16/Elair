import {
  authenticateUser,
  clearUserSavedData,
  createSession,
  createUser,
  deleteSession,
  updateUserAccount,
  updateUserPreferences,
} from '../services/userStoreService.js';
import { SESSION_COOKIE_NAME } from '../utils/authToken.js';

function setSessionCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export async function registerController(req, res, next) {
  try {
    const user = await createUser(req.validatedBody);
    const token = await createSession(user.id);
    setSessionCookie(res, token);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function loginController(req, res, next) {
  try {
    const user = await authenticateUser(req.validatedBody);
    const token = await createSession(user.id);
    setSessionCookie(res, token);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function logoutController(req, res, next) {
  try {
    const token = req.sessionToken;
    if (token) {
      await deleteSession(token);
    }
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      path: '/',
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function meController(req, res) {
  res.json({ user: req.user });
}

export async function updatePreferencesController(req, res, next) {
  try {
    const user = await updateUserPreferences(req.user.id, req.validatedBody);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function updateAccountController(req, res, next) {
  try {
    const user = await updateUserAccount(req.user.id, req.validatedBody);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function clearDataController(req, res, next) {
  try {
    const user = await clearUserSavedData(req.user.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
