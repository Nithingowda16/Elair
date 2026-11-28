import test from 'node:test';
import assert from 'node:assert/strict';

import { TtlCache } from '../services/cacheService.js';
import {
  getRecommendedActivityLevel,
  normalizePollutants,
  roundMetric,
  selectBestDayDate,
} from '../utils/envTransform.js';
import { compareRoutines, computeRoutineMetrics } from '../utils/impactModel.js';

test('TtlCache stores, retrieves, evicts oldest on capacity, and expires entries', () => {
  const cache = new TtlCache(2);
  cache.set('k1', 'v1', 60_000);
  cache.set('k2', 'v2', 60_000);

  // Access k1 so k2 becomes oldest (LRU)
  assert.equal(cache.get('k1'), 'v1');
  cache.set('k3', 'v3', 60_000);

  assert.equal(cache.get('k2'), null);
  assert.equal(cache.get('k1'), 'v1');
  assert.equal(cache.get('k3'), 'v3');

  cache.clear();
  assert.equal(cache.get('k1'), null);
});

test('TtlCache expires entries past their TTL', () => {
  const cache = new TtlCache(5);
  const originalNow = Date.now;
  try {
    Date.now = () => 50_000;
    cache.set('temp', { ok: true }, 1000);
    assert.deepEqual(cache.get('temp'), { ok: true });

    Date.now = () => 52_000;
    assert.equal(cache.get('temp'), null);
  } finally {
    Date.now = originalNow;
  }
});

test('computeRoutineMetrics classifies exposure and emission levels accurately', () => {
  const highPollutionEnv = { current: { aqi: 180 } };
  const highRoutine = computeRoutineMetrics(highPollutionEnv, {
    transport: 'Motorcycle',
    exerciseLocation: 'Outdoors',
    outdoorMinutes: 150,
    windowVentilation: 'Open during peak hours',
  });
  assert.equal(highRoutine.exposureLevel, 'High');
  assert.equal(highRoutine.emissionLevel, 'Moderate');
  assert.equal(highRoutine.emissionScore, 65);

  const cleanRoutine = computeRoutineMetrics(
    { current: { aqi: null } }, // falls back to 75
    {
      transport: 'Bicycle',
      exerciseLocation: 'Indoors',
      outdoorMinutes: 20,
      windowVentilation: 'Timed off-peak ventilation',
    }
  );
  assert.equal(cleanRoutine.exposureLevel, 'Low');
  assert.equal(cleanRoutine.emissionScore, 0);
  assert.equal(cleanRoutine.emissionLevel, 'Minimal');
});

test('compareRoutines calculates relative percentage reduction and saved outdoor minutes', () => {
  const result = compareRoutines(
    { current: { aqi: 130 } },
    {
      transport: 'Cab',
      exerciseLocation: 'Outdoors',
      outdoorMinutes: 120,
      windowVentilation: 'Open during peak hours',
    },
    {
      transport: 'Metro',
      exerciseLocation: 'Indoors',
      outdoorMinutes: 45,
      windowVentilation: 'Timed off-peak ventilation',
    }
  );

  assert.ok(result.recommended.exposureIndex < result.current.exposureIndex);
  assert.ok(result.relativeDifferencePct > 0);
  assert.equal(result.outdoorMinutesReduced, 75);
});

test('envTransform helpers round metrics, normalize pollutants, and select best day', () => {
  assert.equal(roundMetric(12.345, 1), 12.3);
  assert.equal(roundMetric(Number.NaN, 1), null);

  assert.deepEqual(normalizePollutants(null), {
    pm25: null,
    pm10: null,
    no2: null,
    o3: null,
    co: null,
    so2: null,
    usEpaIndex: null,
    gbDefraIndex: null,
  });

  const owmNorm = normalizePollutants({ pm2_5: 14.26, co: 310.7, 'us-epa-index': 2 }, { includeEpaBands: false });
  assert.equal(owmNorm.pm25, 14.3);
  assert.equal(owmNorm.co, 311);
  assert.equal(owmNorm.usEpaIndex, null);

  assert.match(getRecommendedActivityLevel(165), /indoor/i);
  assert.match(getRecommendedActivityLevel(35), /Favorable/i);
  assert.equal(selectBestDayDate([{ date: '2026-11-28', aqi: 110 }, { date: '2026-11-29', aqi: 42 }]), '2026-11-29');
  assert.equal(selectBestDayDate([]), null);
});
