import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import { analyzeHourlyWindows, computeAqiFromWeatherApi, formatHourLabel, getAqiCategory } from '../utils/aqiCalculator.js';
import { weatherApiForecastPayloadSchema, weatherApiSearchArraySchema } from '../validators/weatherSchemas.js';
import { searchCache, weatherCache } from './cacheService.js';
import { getOwmEnvironmentalForecast, searchOwmLocations } from './openWeatherService.js';

const WEATHER_API_BASE = 'https://api.weatherapi.com/v1';
const REQUEST_TIMEOUT_MS = 10000;
const FORECAST_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SEARCH_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function isKeyConfigured(key) {
  return Boolean(key && key.trim().length > 8 && !key.includes('your_weatherapi_key_here'));
}

function roundMetric(val, decimals = 1) {
  if (typeof val !== 'number' || Number.isNaN(val)) return null;
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function normalizePollutants(aq) {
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
    usEpaIndex: aq['us-epa-index'] ?? null,
    gbDefraIndex: aq['gb-defra-index'] ?? null,
  };
}

function transformForecastPayload(rawPayload) {
  const parsed = weatherApiForecastPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    logger.error('WeatherAPI payload validation failed', parsed.error.message);
    throw new AppError('Received unexpected environmental data structure from WeatherAPI.', 502, 'WEATHER_INVALID_PAYLOAD', true);
  }

  const data = parsed.data;
  const currentAqiInfo = computeAqiFromWeatherApi(data.current.air_quality);
  const currentPollutants = normalizePollutants(data.current.air_quality);

  const forecastDays = data.forecast.forecastday.map((dayObj) => {
    const hours = (dayObj.hour || []).map((h) => {
      const hourAqi = computeAqiFromWeatherApi(h.air_quality);
      const timePart = String(h.time).split(' ')[1] || '00:00';
      const hour24 = Number.parseInt(timePart.split(':')[0], 10) || 0;
      return {
        time: h.time,
        hour24,
        label: formatHourLabel(h.time),
        tempC: roundMetric(h.temp_c, 1),
        feelsLikeC: roundMetric(h.feelslike_c, 1),
        humidity: h.humidity,
        windKph: roundMetric(h.wind_kph, 1),
        precipMm: roundMetric(h.precip_mm, 1),
        uv: h.uv,
        condition: h.condition.text,
        aqi: hourAqi.aqi,
        category: hourAqi.category,
        tier: hourAqi.tier,
        pollutants: normalizePollutants(h.air_quality),
      };
    });

    const windows = analyzeHourlyWindows(hours);

    const validPm25 = hours.map((h) => h.pollutants.pm25).filter((v) => v !== null);
    const validPm10 = hours.map((h) => h.pollutants.pm10).filter((v) => v !== null);
    const dayAvgPm25 =
      dayObj.day.air_quality?.pm2_5 ??
      (validPm25.length ? roundMetric(validPm25.reduce((a, b) => a + b, 0) / validPm25.length, 1) : null);
    const dayAvgPm10 =
      dayObj.day.air_quality?.pm10 ??
      (validPm10.length ? roundMetric(validPm10.reduce((a, b) => a + b, 0) / validPm10.length, 1) : null);

    const dayAqiSummary = dayObj.day.air_quality
      ? computeAqiFromWeatherApi(dayObj.day.air_quality)
      : windows.avgAqi !== null
      ? { aqi: windows.avgAqi, ...getAqiCategory(windows.avgAqi) }
      : { aqi: null, ...getAqiCategory(null) };

    let recommendedActivityLevel = 'Normal outdoor activity';
    if (dayAqiSummary.aqi !== null) {
      if (dayAqiSummary.aqi > 150) {
        recommendedActivityLevel = 'Prefer indoor workouts; limit prolonged outdoor exertion';
      } else if (dayAqiSummary.aqi > 100) {
        recommendedActivityLevel = 'Light outdoor activity during lower-AQI window';
      } else if (dayAqiSummary.aqi > 50) {
        recommendedActivityLevel = 'Moderate outdoor activity; sensitive groups pace exertion';
      } else {
        recommendedActivityLevel = 'Favorable for outdoor activities';
      }
    }

    return {
      date: dayObj.date,
      aqi: dayAqiSummary.aqi,
      category: dayAqiSummary.category,
      tier: dayAqiSummary.tier,
      maxAqi: windows.maxAqi,
      minAqi: windows.minAqi,
      avgPm25: dayAvgPm25,
      avgPm10: dayAvgPm10,
      bestWindow: windows.bestWindow,
      peakWindow: windows.peakWindow,
      recommendedActivityLevel,
      weather: {
        maxTempC: roundMetric(dayObj.day.maxtemp_c, 1),
        minTempC: roundMetric(dayObj.day.mintemp_c, 1),
        avgTempC: roundMetric(dayObj.day.avgtemp_c, 1),
        maxWindKph: roundMetric(dayObj.day.maxwind_kph, 1),
        totalPrecipMm: roundMetric(dayObj.day.totalprecip_mm, 1),
        avgHumidity: dayObj.day.avghumidity,
        uv: dayObj.day.uv,
        condition: dayObj.day.condition.text,
      },
      hours,
    };
  });

  let bestDayDate = null;
  const daysWithAqi = forecastDays.filter((d) => typeof d.aqi === 'number');
  if (daysWithAqi.length > 0) {
    daysWithAqi.sort((a, b) => a.aqi - b.aqi);
    bestDayDate = daysWithAqi[0].date;
  }

  const alerts = (data.alerts?.alert || []).map((a) => ({
    headline: a.headline || a.event || 'Environmental Alert',
    severity: a.severity || 'Moderate',
    urgency: a.urgency || '',
    areas: a.areas || '',
    category: a.category || 'Weather',
    event: a.event || 'Advisory',
    description: a.desc || a.note || '',
    instruction: a.instruction || '',
    effective: a.effective || '',
    expires: a.expires || '',
  }));

  return {
    meta: {
      source: 'WeatherAPI',
      lastUpdated: data.current.last_updated,
      fetchedAt: new Date().toISOString(),
      hasAqiData: currentAqiInfo.aqi !== null,
    },
    location: {
      name: data.location.name,
      region: data.location.region,
      country: data.location.country,
      displayName: [data.location.name, data.location.region, data.location.country]
        .filter(Boolean)
        .filter((v, i, arr) => arr.indexOf(v) === i)
        .join(', '),
      lat: data.location.lat,
      lon: data.location.lon,
      localtime: data.location.localtime,
    },
    current: {
      aqi: currentAqiInfo.aqi,
      category: currentAqiInfo.category,
      tier: currentAqiInfo.tier,
      guidance: currentAqiInfo.guidance,
      dominantPollutant: currentAqiInfo.dominantPollutant,
      estimatedFromBand: currentAqiInfo.estimatedFromBand,
      pollutants: currentPollutants,
      weather: {
        tempC: roundMetric(data.current.temp_c, 1),
        feelsLikeC: roundMetric(data.current.feelslike_c, 1),
        humidity: data.current.humidity,
        windKph: roundMetric(data.current.wind_kph, 1),
        precipMm: roundMetric(data.current.precip_mm, 1),
        uv: data.current.uv,
        condition: data.current.condition.text,
      },
    },
    todayWindows: {
      bestWindow: forecastDays[0]?.bestWindow || null,
      peakWindow: forecastDays[0]?.peakWindow || null,
    },
    bestDayDate,
    forecastDays,
    alerts,
  };
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AppError('Environmental data request timed out. Please try again.', 504, 'WEATHER_TIMEOUT', true);
    }
    throw new AppError('Unable to reach WeatherAPI service. Please check your connection and try again.', 502, 'WEATHER_NETWORK_ERROR', true);
  } finally {
    clearTimeout(timer);
  }
}

export async function searchLocations(query) {
  const normalized = query.trim().toLowerCase();
  const cached = searchCache.get(normalized);
  if (cached) return cached;

  const owmKey = process.env.OPENWEATHER_API_KEY;
  const apiKey = process.env.WEATHER_API_KEY;

  if (isKeyConfigured(owmKey) && !isKeyConfigured(apiKey)) {
    const result = await searchOwmLocations(query, owmKey.trim());
    searchCache.set(normalized, result, SEARCH_CACHE_TTL_MS);
    return result;
  }

  if (!isKeyConfigured(apiKey) && !isKeyConfigured(owmKey)) {
    throw new AppError(
      'Weather API key is not configured on the server. Add WEATHER_API_KEY or OPENWEATHER_API_KEY to server/.env.',
      503,
      'API_KEY_NOT_CONFIGURED',
      false
    );
  }

  const url = `${WEATHER_API_BASE}/search.json?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(query)}`;
  const response = await fetchWithTimeout(url);

  if (!response.ok) {
    if ((response.status === 401 || response.status === 403) && isKeyConfigured(owmKey)) {
      const result = await searchOwmLocations(query, owmKey.trim());
      searchCache.set(normalized, result, SEARCH_CACHE_TTL_MS);
      return result;
    }
    const body = await response.json().catch(() => ({}));
    const upstreamMsg = body?.error?.message || '';
    logger.warn(`WeatherAPI search failed (${response.status}): ${upstreamMsg}`);
    if (response.status === 401 || response.status === 403) {
      throw new AppError('WeatherAPI authentication failed. Verify WEATHER_API_KEY in server/.env.', 502, 'WEATHER_AUTH_ERROR', false);
    }
    throw new AppError('Could not search locations right now. Please try again.', 502, 'WEATHER_SEARCH_FAILED', true);
  }

  const raw = await response.json();
  const parsed = weatherApiSearchArraySchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError('Unexpected location search response.', 502, 'WEATHER_INVALID_PAYLOAD', true);
  }

  const result = {
    results: parsed.data.slice(0, 8).map((item) => ({
      id: item.id ?? `${item.lat},${item.lon}`,
      name: item.name,
      region: item.region,
      country: item.country,
      displayName: [item.name, item.region, item.country].filter(Boolean).join(', '),
      lat: item.lat,
      lon: item.lon,
    })),
  };

  searchCache.set(normalized, result, SEARCH_CACHE_TTL_MS);
  return result;
}

export async function getEnvironmentalForecast({ q, lat, lon }) {
  const queryValue = lat !== undefined && lon !== undefined ? `${lat.toFixed(4)},${lon.toFixed(4)}` : q.trim();
  const cacheKey = `live:${queryValue.toLowerCase()}`;

  const cached = weatherCache.get(cacheKey);
  if (cached) {
    return { ...cached, meta: { ...cached.meta, cached: true } };
  }

  const owmKey = process.env.OPENWEATHER_API_KEY;
  const apiKey = process.env.WEATHER_API_KEY;

  if (isKeyConfigured(owmKey) && !isKeyConfigured(apiKey)) {
    const transformed = await getOwmEnvironmentalForecast({ q, lat, lon, apiKey: owmKey.trim() });
    weatherCache.set(cacheKey, transformed, FORECAST_CACHE_TTL_MS);
    return { ...transformed, meta: { ...transformed.meta, cached: false } };
  }

  if (!isKeyConfigured(apiKey) && !isKeyConfigured(owmKey)) {
    throw new AppError(
      'Weather API key is not configured on the server. Add WEATHER_API_KEY or OPENWEATHER_API_KEY to server/.env.',
      503,
      'API_KEY_NOT_CONFIGURED',
      false
    );
  }

  const url = `${WEATHER_API_BASE}/forecast.json?key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(queryValue)}&days=3&aqi=yes&alerts=yes`;
  const response = await fetchWithTimeout(url);

  if (!response.ok) {
    if ((response.status === 401 || response.status === 403) && isKeyConfigured(owmKey)) {
      const transformed = await getOwmEnvironmentalForecast({ q, lat, lon, apiKey: owmKey.trim() });
      weatherCache.set(cacheKey, transformed, FORECAST_CACHE_TTL_MS);
      return { ...transformed, meta: { ...transformed.meta, cached: false } };
    }
    const errBody = await response.json().catch(() => ({}));
    const errCode = errBody?.error?.code;
    logger.warn(`WeatherAPI forecast failed (${response.status}, code=${errCode})`);

    if (errCode === 1006 || response.status === 400) {
      throw new AppError('We could not find that location. Please check the city name and try again.', 404, 'LOCATION_NOT_FOUND', false);
    }
    if (response.status === 401 || response.status === 403) {
      throw new AppError('WeatherAPI authentication failed. Verify WEATHER_API_KEY in server/.env.', 502, 'WEATHER_AUTH_ERROR', false);
    }
    if (response.status === 429) {
      throw new AppError('WeatherAPI rate limit reached. Please wait a moment and try again.', 429, 'WEATHER_RATE_LIMIT', true);
    }
    throw new AppError("We couldn't retrieve the latest environmental data. Please try again.", 502, 'WEATHER_UPSTREAM_ERROR', true);
  }

  const rawData = await response.json();
  const transformed = transformForecastPayload(rawData);

  if (!transformed.meta.hasAqiData) {
    logger.warn(`Missing AQI data for query ${queryValue}`);
  }

  weatherCache.set(cacheKey, transformed, FORECAST_CACHE_TTL_MS);
  return { ...transformed, meta: { ...transformed.meta, cached: false } };
}
