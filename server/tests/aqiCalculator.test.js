import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeHourlyWindows,
  computeAqiFromWeatherApi,
  getAqiCategory,
} from '../utils/aqiCalculator.js';

test('getAqiCategory maps EPA numerical bands accurately', () => {
  assert.equal(getAqiCategory(30).category, 'Good');
  assert.equal(getAqiCategory(75).category, 'Moderate');
  assert.equal(getAqiCategory(135).category, 'Poor');
  assert.equal(getAqiCategory(175).category, 'Unhealthy');
  assert.equal(getAqiCategory(240).category, 'Very Unhealthy');
  assert.equal(getAqiCategory(null).category, 'Unavailable');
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

test('computeAqiFromWeatherApi falls back to us-epa-index when raw pollutants are absent', () => {
  const result = computeAqiFromWeatherApi({
    'us-epa-index': 2,
  });
  assert.equal(result.aqi, 75);
  assert.equal(result.category, 'Moderate');
  assert.equal(result.estimatedFromBand, true);
});

test('analyzeHourlyWindows identifies lowest daytime window and peak pollution window', () => {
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
});
