import test from 'node:test';
import assert from 'node:assert/strict';

import {
  loginSchema,
  registerSchema,
  updateAccountSchema,
  updatePreferencesSchema,
} from '../validators/authSchemas.js';
import { forecastQuerySchema, locationSearchQuerySchema } from '../validators/weatherSchemas.js';
import { aiChatRequestSchema, aiImpactRequestSchema, aiPlanRequestSchema } from '../validators/aiSchemas.js';

test('authSchemas validate register, login, preferences, and account updates', () => {
  const reg = registerSchema.safeParse({
    name: '  Nithin R ',
    email: '  Nithin@Example.COM ',
    password: 'Password123',
    defaultCity: 'Bengaluru',
  });
  assert.equal(reg.success, true);
  assert.equal(reg.data.name, 'Nithin R');
  assert.equal(reg.data.email, 'nithin@example.com');

  const badLogin = loginSchema.safeParse({ email: 'bad-email', password: '' });
  assert.equal(badLogin.success, false);

  const prefs = updatePreferencesSchema.safeParse({
    tempUnit: 'F',
    location: { lat: 12.9716, lon: 77.5946, label: 'Bengaluru' },
  });
  assert.equal(prefs.success, true);

  // Empty account update rejected
  assert.equal(updateAccountSchema.safeParse({}).success, false);

  // Valid phone and base64 image accepted
  const validAcc = updateAccountSchema.safeParse({
    phone: '+91 98765-43210',
    avatarUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  });
  assert.equal(validAcc.success, true);

  // Invalid phone and SVG data URL rejected
  assert.equal(updateAccountSchema.safeParse({ phone: '123' }).success, false);
  assert.equal(
    updateAccountSchema.safeParse({ avatarUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }).success,
    false
  );
});

test('weatherSchemas enforce safe location queries and coordinate bounds', () => {
  assert.equal(locationSearchQuerySchema.safeParse({ q: 'Bengaluru, India' }).success, true);
  assert.equal(locationSearchQuerySchema.safeParse({ q: 'a' }).success, false);
  assert.equal(locationSearchQuerySchema.safeParse({ q: 'Bengaluru<script>' }).success, false);

  assert.equal(forecastQuerySchema.safeParse({ lat: '12.97', lon: '77.59' }).success, true);
  assert.equal(forecastQuerySchema.safeParse({ lat: 95, lon: 77.59 }).success, false);
  assert.equal(forecastQuerySchema.safeParse({}).success, false);
});

test('aiSchemas validate plan, chat, and impact request payloads', () => {
  const baseProfile = {
    ageGroup: 'Adult',
    activities: ['Office', 'Walking'],
    transport: 'Metro',
    outdoorExposure: 'Medium',
    preferredTimes: ['Morning (8–11 AM)'],
  };

  assert.equal(
    aiPlanRequestSchema.safeParse({ location: { q: 'Bengaluru' }, profile: baseProfile }).success,
    true
  );

  assert.equal(
    aiChatRequestSchema.safeParse({
      location: { lat: 12.97, lon: 77.59 },
      profile: baseProfile,
      message: 'Is it safe to jog right now?',
      history: [{ role: 'user', text: 'Hi' }],
    }).success,
    true
  );

  assert.equal(
    aiChatRequestSchema.safeParse({
      location: { q: 'Bengaluru' },
      profile: baseProfile,
      message: '?',
    }).success,
    false
  );

  assert.equal(
    aiImpactRequestSchema.safeParse({
      location: { q: 'Bengaluru' },
      profile: baseProfile,
      currentRoutine: {
        transport: 'Car',
        exerciseLocation: 'Outdoors',
        outdoorMinutes: 90,
        windowVentilation: 'Open during peak hours',
      },
      recommendedRoutine: {
        transport: 'Metro',
        exerciseLocation: 'Indoors',
        outdoorMinutes: 45,
        windowVentilation: 'Timed off-peak ventilation',
      },
    }).success,
    true
  );

  assert.equal(
    aiImpactRequestSchema.safeParse({
      location: { q: 'Bengaluru' },
      profile: baseProfile,
      currentRoutine: {
        transport: 'Car',
        exerciseLocation: 'Outdoors',
        outdoorMinutes: 5, // Below minimum of 10
        windowVentilation: 'Open all day',
      },
      recommendedRoutine: {
        transport: 'Metro',
        exerciseLocation: 'Indoors',
        outdoorMinutes: 45,
        windowVentilation: 'Timed off-peak ventilation',
      },
    }).success,
    false
  );
});
