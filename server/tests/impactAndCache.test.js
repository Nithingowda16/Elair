import test from 'node:test';
import assert from 'node:assert/strict';

import { TtlCache } from '../services/cacheService.js';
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
