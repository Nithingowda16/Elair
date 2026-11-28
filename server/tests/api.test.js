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
import { hashPassword, verifyPassword } from '../utils/authToken.js';

const app = createApp();

async function requestApp(method, urlPath, body = undefined) {
  const reqStream = new PassThrough();
  reqStream.url = urlPath;
  reqStream.method = method;
  reqStream.headers = { host: '127.0.0.1' };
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

test('Protected weather and AI endpoints require authentication (401)', async () => {
  const weatherRes = await requestApp('GET', '/api/weather/forecast?q=Bengaluru');
  assert.equal(weatherRes.status, 401);
  assert.equal(weatherRes.json.error.code, 'UNAUTHORIZED');

  const planRes = await requestApp('POST', '/api/ai/plan', {
    location: { q: 'Bengaluru' },
    profile: {
      ageGroup: 'Adult',
      activities: ['Office'],
      transport: 'Metro',
      outdoorExposure: 'Medium',
      preferredTimes: ['Morning (8–11 AM)'],
    },
  });
  assert.equal(planRes.status, 401);

  const meRes = await requestApp('GET', '/api/auth/me');
  assert.equal(meRes.status, 401);

  const accountRes = await requestApp('PUT', '/api/auth/account', { name: 'Test User' });
  assert.equal(accountRes.status, 401);
});

test('POST /api/auth/register validates input and returns 503 when DATABASE_URL is not configured', async () => {
  const invalidRes = await requestApp('POST', '/api/auth/register', {
    name: 'A',
    email: 'not-an-email',
    password: 'short',
  });
  assert.equal(invalidRes.status, 400);
  assert.equal(invalidRes.json.error.code, 'VALIDATION_ERROR');

  const dbMissingRes = await requestApp('POST', '/api/auth/register', {
    name: 'Amrutha',
    email: 'amrutha@example.com',
    password: 'StrongPassword123',
    defaultCity: 'Bengaluru',
  });
  assert.equal(dbMissingRes.status, 503);
  assert.equal(dbMissingRes.json.error.code, 'DB_NOT_CONFIGURED');
});

test('Unknown routes return sanitized 404 error without stack traces', async () => {
  const res = await requestApp('GET', '/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.json.error.code, 'NOT_FOUND');
  assert.equal('stack' in res.json.error, false);
});
