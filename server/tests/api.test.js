import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { EventEmitter } from 'node:events';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = '';
process.env.WEATHER_API_KEY = '';
process.env.OPENWEATHER_API_KEY = '';
process.env.GEMINI_API_KEY = '';

import { createApp } from '../app.js';
import { handler as netlifyHandler } from '../netlifyHandler.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { AppError } from '../utils/appError.js';
import { hashPassword, verifyPassword } from '../utils/authToken.js';

const app = createApp();

async function requestApp(method, urlPath, body = undefined, extraHeaders = {}) {
  const reqStream = new PassThrough();
  reqStream.url = urlPath;
  reqStream.method = method;
  reqStream.headers = { host: '127.0.0.1', ...extraHeaders };
  const fakeSocket = new PassThrough();
  fakeSocket.remoteAddress = '127.0.0.1';
  reqStream.connection = fakeSocket;
  reqStream.socket = fakeSocket;

  if (body !== undefined) {
    const raw = JSON.stringify(body);
    reqStream.headers['content-type'] = 'application/json';
    reqStream.headers['content-length'] = String(Buffer.byteLength(raw));
    reqStream.end(raw);
  } else {
    reqStream.end();
  }

  return new Promise((resolve, reject) => {
    const res = new EventEmitter();
    res.statusCode = 200;
    const headers = {};
    const chunks = [];

    res.setHeader = (k, v) => {
      headers[k.toLowerCase()] = v;
    };
    res.getHeader = (k) => headers[k.toLowerCase()];
    res.removeHeader = (k) => {
      delete headers[k.toLowerCase()];
    };
    res.writeHead = (code, hdrs = {}) => {
      res.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        headers[k.toLowerCase()] = v;
      }
      return res;
    };
    res.write = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      const text = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, headers, text, json });
      res.emit('finish');
    };

    app.handle(reqStream, res, (err) => {
      if (err) reject(err);
    });
  });
}

test('Password hashing uses per-user salt and verifies accurately', () => {
  const hashA = hashPassword('StrongPass123!');
  const hashB = hashPassword('StrongPass123!');
  assert.notEqual(hashA, hashB);
  assert.equal(verifyPassword('StrongPass123!', hashA), true);
  assert.equal(verifyPassword('WrongPass123!', hashA), false);
});

test('GET /api/health returns service status and integration flags without secrets', async () => {
  const res = await requestApp('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.json.status, 'ok');
  assert.equal(res.json.service, 'Elair API');
  assert.equal(res.json.integrations.databaseConfigured, false);
  assert.equal(res.json.integrations.weatherApiConfigured, false);
  assert.equal(res.json.integrations.geminiConfigured, false);
  assert.equal('DATABASE_URL' in res.json, false);
  assert.equal('WEATHER_API_KEY' in res.json, false);
});

test('All protected weather, AI, and auth endpoints require authentication (401)', async () => {
  const checks = [
    ['GET', '/api/weather/search?q=Bengaluru'],
    ['GET', '/api/weather/forecast?q=Bengaluru'],
    ['GET', '/api/weather/latest'],
    ['GET', '/api/ai/plan/latest'],
    ['GET', '/api/ai/chat/history'],
    ['GET', '/api/ai/impact/latest'],
    [
      'POST',
      '/api/ai/plan',
      {
        location: { q: 'Bengaluru' },
        profile: {
          ageGroup: 'Adult',
          activities: ['Office'],
          transport: 'Metro',
          outdoorExposure: 'Medium',
          preferredTimes: ['Morning (8–11 AM)'],
        },
      },
    ],
    [
      'POST',
      '/api/ai/chat',
      {
        location: { q: 'Bengaluru' },
        profile: {
          ageGroup: 'Adult',
          activities: ['Office'],
          transport: 'Metro',
          outdoorExposure: 'Medium',
          preferredTimes: ['Morning (8–11 AM)'],
        },
        message: 'Can I jog now?',
      },
    ],
    ['GET', '/api/auth/me'],
    ['PUT', '/api/auth/preferences', { tempUnit: 'F' }],
    ['PUT', '/api/auth/account', { name: 'Test User' }],
    ['DELETE', '/api/auth/data'],
  ];

  for (const [method, path, body] of checks) {
    const res = await requestApp(method, path, body);
    assert.equal(res.status, 401, `Expected 401 for ${method} ${path}, got ${res.status}`);
    assert.equal(res.json.error.code, 'UNAUTHORIZED');
  }
});

test('POST /api/auth/register and /login validate input and report 503 when DB is unconfigured', async () => {
  const invalidReg = await requestApp('POST', '/api/auth/register', {
    name: 'A',
    email: 'not-an-email',
    password: 'short',
  });
  assert.equal(invalidReg.status, 400);
  assert.equal(invalidReg.json.error.code, 'VALIDATION_ERROR');

  const dbMissingReg = await requestApp('POST', '/api/auth/register', {
    name: 'Amrutha',
    email: 'amrutha@example.com',
    password: 'StrongPassword123',
    defaultCity: 'Bengaluru',
  });
  assert.equal(dbMissingReg.status, 503);
  assert.equal(dbMissingReg.json.error.code, 'DB_NOT_CONFIGURED');

  const invalidLogin = await requestApp('POST', '/api/auth/login', {
    email: 'invalid',
    password: '',
  });
  assert.equal(invalidLogin.status, 400);
  assert.equal(invalidLogin.json.error.code, 'VALIDATION_ERROR');

  const dbMissingLogin = await requestApp('POST', '/api/auth/login', {
    email: 'amrutha@example.com',
    password: 'StrongPassword123',
  });
  assert.equal(dbMissingLogin.status, 503);
  assert.equal(dbMissingLogin.json.error.code, 'DB_NOT_CONFIGURED');
});

test('POST /api/auth/logout succeeds gracefully without an active session cookie', async () => {
  const res = await requestApp('POST', '/api/auth/logout');
  assert.equal(res.status, 200);
  assert.equal(res.json.ok, true);
});

test('CORS enforces allowlisted origins and blocks unauthorized origins', async () => {
  const allowed = await requestApp('GET', '/api/health', undefined, {
    origin: 'http://localhost:5173',
  });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');

  const blocked = await requestApp('GET', '/api/health', undefined, {
    origin: 'https://untrusted.example.com',
  });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.json.error.code, 'CORS_FORBIDDEN');
});

test('Unknown routes return sanitized 404 error without stack traces', async () => {
  const res = await requestApp('GET', '/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.json.error.code, 'NOT_FOUND');
  assert.equal('stack' in res.json.error, false);
});

test('errorHandler sanitizes unexpected errors and preserves operational AppError codes', () => {
  const makeMockRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return out;
      },
      out,
    };
  };

  const opRes = makeMockRes();
  errorHandler(new AppError('Invalid city', 422, 'INVALID_CITY', false), {}, opRes, () => {});
  assert.equal(opRes.out.statusCode, 422);
  assert.equal(opRes.out.body.error.code, 'INVALID_CITY');
  assert.equal(opRes.out.body.error.retryable, false);

  const unexpRes = makeMockRes();
  errorHandler(new Error('secret db string leaked'), {}, unexpRes, () => {});
  assert.equal(unexpRes.out.statusCode, 500);
  assert.equal(unexpRes.out.body.error.code, 'INTERNAL_ERROR');
  assert.equal(unexpRes.out.body.error.message.includes('secret'), false);
});

test('Netlify serverless handler normalizes /.netlify/functions/api/health path', async () => {
  const response = await netlifyHandler(
    {
      httpMethod: 'GET',
      path: '/.netlify/functions/api/health',
      headers: { host: 'elair.netlify.app' },
      queryStringParameters: {},
    },
    {}
  );
  assert.equal(response.statusCode, 200);
  const parsed = JSON.parse(response.body);
  assert.equal(parsed.status, 'ok');
  assert.equal(parsed.service, 'Elair API');
});
