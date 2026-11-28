import crypto from 'node:crypto';
import { dbQuery } from '../db/neonDb.js';
import { hashPassword, verifyPassword } from '../utils/authToken.js';
import { AppError } from '../utils/appError.js';

const SESSION_TTL_DAYS = 7;

export const DEFAULT_PROFILE = {
  ageGroup: 'Adult',
  activities: ['Office', 'Walking'],
  transport: 'Metro',
  outdoorExposure: 'Medium',
  preferredTimes: ['Morning (8–11 AM)', 'Evening (6–9 PM)'],
};

const USER_SELECT_COLUMNS =
  'id, name, email, phone, avatar_url, saved_location, profile, temp_unit, created_at';

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function sanitizeUserRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || null,
    avatarUrl: row.avatar_url || null,
    savedLocation: row.saved_location || null,
    profile: row.profile || DEFAULT_PROFILE,
    tempUnit: row.temp_unit === 'F' ? 'F' : 'C',
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

export async function createUser({ name, email, password, defaultCity, location }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await dbQuery('SELECT id FROM users WHERE email = $1 LIMIT 1', [normalizedEmail]);
  if (existing.rowCount > 0) {
    throw new AppError('An account with this email already exists. Please sign in instead.', 409, 'EMAIL_EXISTS', false);
  }

  const id = crypto.randomUUID();
  let savedLocation = null;
  if (location) {
    savedLocation = {
      label: location.label || location.q || `${location.lat}, ${location.lon}`,
      q: location.q,
      lat: location.lat,
      lon: location.lon,
    };
  } else if (defaultCity && defaultCity.trim().length >= 2) {
    const cityName = defaultCity.trim();
    savedLocation = { label: cityName, q: cityName };
  }

  const res = await dbQuery(
    `INSERT INTO users (id, name, email, password_hash, saved_location, profile, temp_unit)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, 'C')
     RETURNING ${USER_SELECT_COLUMNS}`,
    [
      id,
      name.trim(),
      normalizedEmail,
      hashPassword(password),
      savedLocation ? JSON.stringify(savedLocation) : null,
      JSON.stringify(DEFAULT_PROFILE),
    ]
  );

  return sanitizeUserRow(res.rows[0]);
}

export async function authenticateUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const res = await dbQuery(
    `SELECT id, name, email, phone, avatar_url, password_hash, saved_location, profile, temp_unit, created_at
     FROM users
     WHERE email = $1
     LIMIT 1`,
    [normalizedEmail]
  );

  const row = res.rows[0];
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new AppError('Invalid email or password. Please check your credentials and try again.', 401, 'INVALID_CREDENTIALS', false);
  }

  return sanitizeUserRow(row);
}

export async function createSession(userId) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await dbQuery(
    `INSERT INTO sessions (id, token_hash, user_id, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [id, tokenHash, userId, expiresAt]
  );

  return rawToken;
}

export async function findUserBySessionToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const tokenHash = hashSessionToken(rawToken);
  const res = await dbQuery(
    `SELECT u.id, u.name, u.email, u.phone, u.avatar_url, u.saved_location, u.profile, u.temp_unit, u.created_at
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  if (res.rowCount === 0) return null;
  return sanitizeUserRow(res.rows[0]);
}

export async function deleteSession(rawToken) {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  await dbQuery('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
}

export async function updateUserPreferences(userId, { location, profile, tempUnit }) {
  const res = await dbQuery(
    `UPDATE users
     SET
       saved_location = COALESCE($2::jsonb, saved_location),
       profile = COALESCE($3::jsonb, profile),
       temp_unit = COALESCE($4, temp_unit),
       updated_at = NOW()
     WHERE id = $1
     RETURNING ${USER_SELECT_COLUMNS}`,
    [
      userId,
      location ? JSON.stringify(location) : null,
      profile ? JSON.stringify(profile) : null,
      tempUnit || null,
    ]
  );

  if (res.rowCount === 0) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND', false);
  }
  return sanitizeUserRow(res.rows[0]);
}

export async function updateUserAccount(userId, { name, email, phone, avatarUrl }) {
  let normalizedEmail = null;
  if (email !== undefined) {
    normalizedEmail = email.trim().toLowerCase();
    const conflict = await dbQuery(
      'SELECT id FROM users WHERE email = $1 AND id <> $2 LIMIT 1',
      [normalizedEmail, userId]
    );
    if (conflict.rowCount > 0) {
      throw new AppError(
        'Another account is already using this email address.',
        409,
        'EMAIL_EXISTS',
        false
      );
    }
  }

  const updatePhone = phone !== undefined;
  const normalizedPhone = phone && phone.trim().length > 0 ? phone.trim() : null;
  const updateAvatar = avatarUrl !== undefined;
  const normalizedAvatar = avatarUrl && avatarUrl.trim().length > 0 ? avatarUrl.trim() : null;

  const res = await dbQuery(
    `UPDATE users
     SET
       name = COALESCE($2, name),
       email = COALESCE($3, email),
       phone = CASE WHEN $4::boolean THEN $5 ELSE phone END,
       avatar_url = CASE WHEN $6::boolean THEN $7 ELSE avatar_url END,
       updated_at = NOW()
     WHERE id = $1
     RETURNING ${USER_SELECT_COLUMNS}`,
    [
      userId,
      name !== undefined ? name.trim() : null,
      normalizedEmail,
      updatePhone,
      normalizedPhone,
      updateAvatar,
      normalizedAvatar,
    ]
  );

  if (res.rowCount === 0) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND', false);
  }
  return sanitizeUserRow(res.rows[0]);
}

export async function clearUserSavedData(userId) {
  await dbQuery('DELETE FROM environmental_snapshots WHERE user_id = $1', [userId]);
  await dbQuery('DELETE FROM daily_plans WHERE user_id = $1', [userId]);
  await dbQuery('DELETE FROM assistant_messages WHERE user_id = $1', [userId]);
  await dbQuery('DELETE FROM impact_analyses WHERE user_id = $1', [userId]);
  const res = await dbQuery(
    `UPDATE users
     SET saved_location = NULL, profile = $2::jsonb, updated_at = NOW()
     WHERE id = $1
     RETURNING ${USER_SELECT_COLUMNS}`,
    [userId, JSON.stringify(DEFAULT_PROFILE)]
  );
  return sanitizeUserRow(res.rows[0]);
}
