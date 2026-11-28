import pg from 'pg';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';

const { Pool } = pg;

let pool = null;
let initializedPromise = null;

export function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.trim().length > 10 && !url.includes('user:password@ep-example'));
}

function getPool() {
  if (!isDatabaseConfigured()) {
    throw new AppError(
      'Neon PostgreSQL database (DATABASE_URL) is not configured on the server. Add DATABASE_URL to server/.env.',
      503,
      'DB_NOT_CONFIGURED',
      false
    );
  }

  if (!pool) {
    const connString = process.env.DATABASE_URL.trim();
    const isLocal = connString.includes('localhost') || connString.includes('127.0.0.1');
    pool = new Pool({
      connectionString: connString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    pool.on('error', (err) => {
      logger.error('Unexpected PostgreSQL pool error', err);
    });
  }
  return pool;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  password_hash TEXT NOT NULL,
  saved_location JSONB,
  profile JSONB NOT NULL,
  temp_unit TEXT NOT NULL DEFAULT 'C',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY,
  token_hash TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS environmental_snapshots (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  location_key TEXT NOT NULL,
  location_name TEXT NOT NULL,
  aqi INTEGER,
  category TEXT,
  payload JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_env_snapshots_user_time ON environmental_snapshots(user_id, fetched_at DESC);

CREATE TABLE IF NOT EXISTS daily_plans (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  location_key TEXT NOT NULL,
  model TEXT NOT NULL,
  plan JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_plans_user_loc ON daily_plans(user_id, location_key, created_at DESC);

CREATE TABLE IF NOT EXISTS assistant_messages (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  location_name TEXT NOT NULL,
  question TEXT NOT NULL,
  reply JSONB NOT NULL,
  model TEXT NOT NULL,
  last_updated TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assistant_messages_user_time ON assistant_messages(user_id, created_at ASC);

CREATE TABLE IF NOT EXISTS impact_analyses (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  location_name TEXT NOT NULL,
  current_routine JSONB NOT NULL,
  recommended_routine JSONB NOT NULL,
  comparison_metrics JSONB NOT NULL,
  analysis JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_impact_analyses_user_time ON impact_analyses(user_id, created_at DESC);
`;

export async function ensureSchema() {
  const activePool = getPool();
  if (!initializedPromise) {
    initializedPromise = activePool.query(SCHEMA_SQL).catch((err) => {
      initializedPromise = null;
      logger.error('Failed to initialize Neon PostgreSQL schema', err);
      throw new AppError(
        'Could not connect to Neon PostgreSQL database. Check DATABASE_URL in server/.env.',
        503,
        'DB_CONNECTION_ERROR',
        true
      );
    });
  }
  await initializedPromise;
}

export async function dbQuery(text, params = []) {
  await ensureSchema();
  const activePool = getPool();
  try {
    return await activePool.query(text, params);
  } catch (err) {
    logger.error('Database query error', err);
    throw new AppError('Database operation failed. Please try again.', 500, 'DB_QUERY_ERROR', true);
  }
}

export async function closeDbPool() {
  if (pool) {
    await pool.end();
    pool = null;
    initializedPromise = null;
  }
}
