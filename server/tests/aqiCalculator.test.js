import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeHourlyWindows,
  computeAqiFromWeatherApi,
  formatHourLabel,
  getAqiCategory,
} from '../utils/aqiCalculator.js';

test('getAqiCategory maps all EPA numerical bands and edge values accurately', () => {
  assert.equal(getAqiCategory(0).category, 'Good');
  assert.equal(getAqiCategory(50).category, 'Good');
  assert.equal(getAqiCategory(51).category, 'Moderate');
  assert.equal(getAqiCategory(100).category, 'Moderate');
  assert.equal(getAqiCategory(101).category, 'Poor');
  assert.equal(getAqiCategory(150).category, 'Poor');
  assert.equal(getAqiCategory(151).category, 'Unhealthy');
  assert.equal(getAqiCategory(200).category, 'Unhealthy');
  assert.equal(getAqiCategory(201).category, 'Very Unhealthy');
  assert.equal(getAqiCategory(350).category, 'Very Unhealthy');
  assert.equal(getAqiCategory(null).category, 'Unavailable');
  assert.equal(getAqiCategory(Number.NaN).category, 'Unavailable');
});

test('computeAqiFromWeatherApi calculates numerical AQI from pollutant concentrations', () => {
  const result = computeAqiFromWeatherApi({
    pm2_5: 48.2,
    pm10: 76.5,
    no2: 31.0,
    o3: 48.0,
    so2: 9.4,
    co: 430.0,
    'us-epa-index': 3,
  });

  assert.equal(result.dominantPollutant, 'PM2.5');
  assert.equal(result.estimatedFromBand, false);
  assert.ok(result.aqi >= 120 && result.aqi <= 150, `Expected Poor band AQI, got ${result.aqi}`);
  assert.equal(result.category, 'Poor');
});

test('computeAqiFromWeatherApi selects non-PM2.5 dominant pollutant and handles empty/negative inputs', () => {
  const ozoneDominated = computeAqiFromWeatherApi({
    pm2_5: 5.0,
    o3: 180.0, // ~92 ppb -> Unhealthy range (151-200)
  });
  assert.equal(ozoneDominated.dominantPollutant, 'O3');
  assert.equal(ozoneDominated.category, 'Unhealthy');

  const noData = computeAqiFromWeatherApi(null);
  assert.equal(noData.aqi, null);
  assert.equal(noData.category, 'Unavailable');

  const negativeOnly = computeAqiFromWeatherApi({ pm2_5: -5 });
  assert.equal(negativeOnly.aqi, null);
});

test('computeAqiFromWeatherApi falls back to us-epa-index when raw pollutants are absent', () => {
  const result = computeAqiFromWeatherApi({
    'us-epa-index': 2,
  });
  assert.equal(result.aqi, 75);
  assert.equal(result.category, 'Moderate');
  assert.equal(result.estimatedFromBand, true);
});

test('formatHourLabel formats 24h timestamps to 12h clock labels cleanly', () => {
  assert.equal(formatHourLabel('2026-11-28 00:00'), '12 AM');
  assert.equal(formatHourLabel('2026-11-28 09:00'), '9 AM');
  assert.equal(formatHourLabel('2026-11-28 12:00'), '12 PM');
  assert.equal(formatHourLabel('2026-11-28 18:00'), '6 PM');
});

test('analyzeHourlyWindows handles standard, empty, and single-hour arrays', () => {
  const empty = analyzeHourlyWindows([]);
  assert.equal(empty.bestWindow, null);
  assert.equal(empty.peakWindow, null);
  assert.equal(empty.avgAqi, null);

  const single = analyzeHourlyWindows([{ hour24: 23, label: '11 PM', aqi: 80 }]);
  assert.equal(single.bestWindow.startLabel, '11 PM');
  assert.equal(single.bestWindow.endLabel, '12 AM');
  assert.equal(single.avgAqi, 80);

  const hours = [
    { hour24: 6, label: '6 AM', aqi: 90 },
    { hour24: 7, label: '7 AM', aqi: 120 },
    { hour24: 8, label: '8 AM', aqi: 155 },
    { hour24: 9, label: '9 AM', aqi: 145 },
    { hour24: 14, label: '2 PM', aqi: 68 },
    { hour24: 15, label: '3 PM', aqi: 72 },
  ];

  const windows = analyzeHourlyWindows(hours);
  assert.equal(windows.bestWindow.startLabel, '2 PM');
  assert.equal(windows.bestWindow.endLabel, '4 PM');
  assert.equal(windows.bestWindow.avgAqi, 70);

  assert.equal(windows.peakWindow.startLabel, '8 AM');
  assert.equal(windows.peakWindow.avgAqi, 150);
  assert.equal(windows.minAqi, 68);
  assert.equal(windows.maxAqi, 155);
});
