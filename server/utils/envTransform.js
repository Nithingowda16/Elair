import { AppError } from './appError.js';

const DEFAULT_TIMEOUT_MS = 10000;

/** Rounds a finite numeric value to the requested decimal places, or returns null. */
export function roundMetric(val, decimals = 1) {
  if (typeof val !== 'number' || Number.isNaN(val)) return null;
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

/** Normalizes pollutant concentrations (µg/m³) into a consistent API shape. */
export function normalizePollutants(aq, { includeEpaBands = true } = {}) {
  if (!aq) {
    return {
      pm25: null,
      pm10: null,
      no2: null,
      o3: null,
      co: null,
      so2: null,
      usEpaIndex: null,
      gbDefraIndex: null,
    };
  }
  return {
    pm25: roundMetric(aq.pm2_5, 1),
    pm10: roundMetric(aq.pm10, 1),
    no2: roundMetric(aq.no2, 1),
    o3: roundMetric(aq.o3, 1),
    co: roundMetric(aq.co, 0),
    so2: roundMetric(aq.so2, 1),
    usEpaIndex: includeEpaBands ? aq['us-epa-index'] ?? null : null,
    gbDefraIndex: includeEpaBands ? aq['gb-defra-index'] ?? null : null,
  };
}

/** Maps a numerical AQI value into concise daily activity guidance. */
export function getRecommendedActivityLevel(aqi) {
  if (aqi === null || aqi === undefined) return 'Normal outdoor activity';
  if (aqi > 150) return 'Prefer indoor workouts; limit prolonged outdoor exertion';
  if (aqi > 100) return 'Light outdoor activity during lower-AQI window';
  if (aqi > 50) return 'Moderate outdoor activity; sensitive groups pace exertion';
  return 'Favorable for outdoor activities';
}

/** Returns the forecast date string with the lowest AQI, or null if none exist. */
export function selectBestDayDate(forecastDays) {
  const daysWithAqi = (forecastDays || []).filter((d) => typeof d.aqi === 'number');
  if (daysWithAqi.length === 0) return null;
  daysWithAqi.sort((a, b) => a.aqi - b.aqi);
  return daysWithAqi[0].date;
}

/** Executes fetch() with an AbortController timeout and mapped AppError failures. */
export async function fetchWithTimeout(
  url,
  {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    networkErrorMessage = 'Unable to reach environmental data service. Please try again.',
  } = {}
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AppError('Environmental data request timed out. Please try again.', 504, 'WEATHER_TIMEOUT', true);
    }
    throw new AppError(networkErrorMessage, 502, 'WEATHER_NETWORK_ERROR', true);
  } finally {
    clearTimeout(timer);
  }
}
