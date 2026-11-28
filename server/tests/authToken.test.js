import test from 'node:test';
import assert from 'node:assert/strict';

process.env.AUTH_SECRET = 'test_auth_secret_key_for_unit_tests_1234';

import {
  createSessionToken,
  hashPassword,
  parseCookies,
  verifyPassword,
  verifySessionToken,
} from '../utils/authToken.js';

test('hashPassword and verifyPassword handle valid, invalid, and malformed hashes', () => {
  const hashA = hashPassword('MySecurePass#99');
  const hashB = hashPassword('MySecurePass#99');

  assert.notEqual(hashA, hashB);
  assert.equal(hashA.split(':').length, 2);
  assert.equal(verifyPassword('MySecurePass#99', hashA), true);
  assert.equal(verifyPassword('WrongPassword', hashA), false);
  assert.equal(verifyPassword('MySecurePass#99', 'malformed-without-colon'), false);
  assert.equal(verifyPassword('MySecurePass#99', 'salt:short'), false);
});

test('createSessionToken and verifySessionToken validate signatures and expiration', () => {
  const user = { id: 'user_123', email: 'nithin@example.com' };
  const token = createSessionToken(user);
  const parts = token.split('.');
  assert.equal(parts.length, 2);

  const payload = verifySessionToken(token);
  assert.equal(payload.sub, 'user_123');
  assert.equal(payload.email, 'nithin@example.com');
  assert.ok(payload.exp > Date.now());

  // Tampered payload
  const tamperedPayload = Buffer.from(
    JSON.stringify({ sub: 'admin_999', email: 'evil@example.com', exp: Date.now() + 60000 }),
    'utf8'
  ).toString('base64url');
  assert.equal(verifySessionToken(`${tamperedPayload}.${parts[1]}`), null);

  // Tampered signature
  const flippedSig = parts[1].slice(0, -1) + (parts[1].endsWith('a') ? 'b' : 'a');
  assert.equal(verifySessionToken(`${parts[0]}.${flippedSig}`), null);

  // Invalid inputs
  assert.equal(verifySessionToken(null), null);
  assert.equal(verifySessionToken(''), null);
  assert.equal(verifySessionToken('onlyonepart'), null);
});

test('verifySessionToken rejects expired tokens', () => {
  const originalNow = Date.now;
  try {
    Date.now = () => 1_000_000;
    const token = createSessionToken({ id: 'u1', email: 'u1@example.com' });
    // Advance past 7-day TTL
    Date.now = () => 1_000_000 + 8 * 24 * 60 * 60 * 1000;
    assert.equal(verifySessionToken(token), null);
  } finally {
    Date.now = originalNow;
  }
});

test('parseCookies parses encoded cookies and ignores malformed segments', () => {
  assert.deepEqual(parseCookies(undefined), {});
  assert.deepEqual(parseCookies(''), {});
  assert.deepEqual(
    parseCookies('elair_session=abc%3D123.xyz; theme=green; invalidsegment; empty='),
    {
      elair_session: 'abc=123.xyz',
      theme: 'green',
      empty: '',
    }
  );
});
