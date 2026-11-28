import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import {
  analyzeHourlyWindows,
  computeAqiFromWeatherApi,
  formatHourLabel,
  getAqiCategory,
} from '../utils/aqiCalculator.js';

const OWM_API_BASE = 'https://api.openweathermap.org';
const REQUEST_TIMEOUT_MS = 10000;

function roundMetric(val, decimals = 1) {
  if (typeof val !== 'number' || Number.isNaN(val)) return null;
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function normalizeOwmComponents(comp) {
  if (!comp) {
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
    pm25: roundMetric(comp.pm2_5, 1),
    pm10: roundMetric(comp.pm10, 1),
    no2: roundMetric(comp.no2, 1),
    o3: roundMetric(comp.o3, 1),
    co: roundMetric(comp.co, 0),
    so2: roundMetric(comp.so2, 1),
    usEpaIndex: null,
    gbDefraIndex: null,
  };
}

async function fetchOwmJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      logger.warn(`OpenWeatherMap request failed (${res.status}): ${body?.message || ''}`);
      if (res.status === 401 || res.status === 403) {
        throw new AppError(
          'Environmental API authentication failed. Please check your API key.',
          502,
          'WEATHER_AUTH_ERROR',
          false
        );
      }
      if (res.status === 404) {
        throw new AppError('Location could not be found. Please try another city name.', 404, 'LOCATION_NOT_FOUND', false);
      }
      if (res.status === 429) {
        throw new AppError('Environmental data rate limit reached. Please try again shortly.', 429, 'WEATHER_RATE_LIMIT', true);
      }
      throw new AppError("We couldn't retrieve the latest environmental data. Please try again.", 502, 'WEATHER_UPSTREAM_ERROR', true);
    }
    return await res.json();
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err.name === 'AbortError') {
      throw new AppError('Environmental data request timed out. Please try again.', 504, 'WEATHER_TIMEOUT', true);
    }
    throw new AppError('Unable to reach environmental data service. Please try again.', 502, 'WEATHER_NETWORK_ERROR', true);
  } finally {
    clearTimeout(timer);
  }
}

function toLocalDateStr(unixSec, tzOffsetSec) {
  const d = new Date((unixSec + tzOffsetSec) * 1000);
  return d.toISOString().slice(0, 10);
}

function toLocalDateTimeStr(unixSec, tzOffsetSec) {
  const d = new Date((unixSec + tzOffsetSec) * 1000);
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)}`;
}

export async function searchOwmLocations(query, apiKey) {
  const url = `${OWM_API_BASE}/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=8&appid=${encodeURIComponent(apiKey)}`;
  const items = await fetchOwmJson(url);
  if (!Array.isArray(items)) return { results: [] };

  return {
    results: items.map((item, idx) => ({
      id: `${item.lat},${item.lon},${idx}`,
      name: item.name,
      region: item.state || '',
      country: item.country || '',
      displayName: [item.name, item.state, item.country].filter(Boolean).join(', '),
      lat: item.lat,
      lon: item.lon,
    })),
  };
}

export async function getOwmEnvironmentalForecast({ q, lat, lon, apiKey }) {
  let targetLat = lat;
  let targetLon = lon;
  let resolvedName = q || 'Selected Location';
  let resolvedRegion = '';
  let resolvedCountry = '';

  if (targetLat === undefined || targetLon === undefined) {
    // Check if q is "lat,lon"
    const coordMatch = String(q || '').trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (coordMatch) {
      targetLat = Number.parseFloat(coordMatch[1]);
      targetLon = Number.parseFloat(coordMatch[2]);
    } else {
      const geo = await searchOwmLocations(q, apiKey);
      if (!geo.results.length) {
        throw new AppError('We could not find that location. Please check the city name and try again.', 404, 'LOCATION_NOT_FOUND', false);
      }
      targetLat = geo.results[0].lat;
      targetLon = geo.results[0].lon;
      resolvedName = geo.results[0].name;
      resolvedRegion = geo.results[0].region;
      resolvedCountry = geo.results[0].country;
    }
  }

  const [currWeather, forecastWeather, currAir, forecastAir] = await Promise.all([
    fetchOwmJson(
      `${OWM_API_BASE}/data/2.5/weather?lat=${targetLat}&lon=${targetLon}&units=metric&appid=${encodeURIComponent(apiKey)}`
    ),
    fetchOwmJson(
      `${OWM_API_BASE}/data/2.5/forecast?lat=${targetLat}&lon=${targetLon}&units=metric&appid=${encodeURIComponent(apiKey)}`
    ),
    fetchOwmJson(
      `${OWM_API_BASE}/data/2.5/air_pollution?lat=${targetLat}&lon=${targetLon}&appid=${encodeURIComponent(apiKey)}`
    ),
    fetchOwmJson(
      `${OWM_API_BASE}/data/2.5/air_pollution/forecast?lat=${targetLat}&lon=${targetLon}&appid=${encodeURIComponent(apiKey)}`
    ),
  ]);

  const tzOffset = currWeather.timezone ?? forecastWeather.city?.timezone ?? 0;
  const locName = currWeather.name || resolvedName;
  const locCountry = currWeather.sys?.country || forecastWeather.city?.country || resolvedCountry;
  const displayName = [locName, resolvedRegion, locCountry]
    .filter(Boolean)
    .filter((v, i, a) => a.indexOf(v) === i)
    .join(', ');

  const currAirItem = currAir.list?.[0];
  const currentComponents = currAirItem?.components || null;
  const currentAqiInfo = computeAqiFromWeatherApi(currentComponents);
  const currentPollutants = normalizeOwmComponents(currentComponents);

  const nowDt = currWeather.dt || Math.floor(Date.now() / 1000);
  const lastUpdated = toLocalDateTimeStr(nowDt, tzOffset);
  const currCondText = currWeather.weather?.[0]?.description
    ? currWeather.weather[0].description.replace(/^\w/, (c) => c.toUpperCase())
    : 'Clear';

  // Index 3-hour weather forecast slots for nearest-hour weather lookup
  const weatherSlots = (forecastWeather.list || []).map((slot) => ({
    dt: slot.dt,
    tempC: slot.main?.temp ?? currWeather.main?.temp ?? 22,
    feelsLikeC: slot.main?.feels_like ?? currWeather.main?.feels_like ?? 22,
    humidity: slot.main?.humidity ?? currWeather.main?.humidity ?? 50,
    windKph: roundMetric((slot.wind?.speed ?? 0) * 3.6, 1) ?? 0,
    precipMm: roundMetric((slot.rain?.['3h'] ?? slot.snow?.['3h'] ?? 0) / 3, 1) ?? 0,
    condition: slot.weather?.[0]?.description
      ? slot.weather[0].description.replace(/^\w/, (c) => c.toUpperCase())
      : currCondText,
  }));

  function nearestWeatherSlot(dt) {
    if (weatherSlots.length === 0) {
      return {
        tempC: roundMetric(currWeather.main?.temp, 1) ?? 22,
        feelsLikeC: roundMetric(currWeather.main?.feels_like, 1) ?? 22,
        humidity: currWeather.main?.humidity ?? 50,
        windKph: roundMetric((currWeather.wind?.speed ?? 0) * 3.6, 1) ?? 0,
        precipMm: roundMetric(currWeather.rain?.['1h'] ?? 0, 1) ?? 0,
        condition: currCondText,
      };
    }
    let best = weatherSlots[0];
    let bestDiff = Math.abs(best.dt - dt);
    for (const slot of weatherSlots) {
      const diff = Math.abs(slot.dt - dt);
      if (diff < bestDiff) {
        best = slot;
        bestDiff = diff;
      }
    }
    return best;
  }

  // Group air pollution forecast hourly items into the next 3 local calendar days
  const airPoints = [...(currAir.list || []), ...(forecastAir.list || [])];
  const dayMap = new Map();

  for (const pt of airPoints) {
    const dateStr = toLocalDateStr(pt.dt, tzOffset);
    if (!dayMap.has(dateStr)) {
      if (dayMap.size >= 3) continue;
      dayMap.set(dateStr, []);
    }
    const timeStr = toLocalDateTimeStr(pt.dt, tzOffset);
    const hour24 = Number.parseInt(timeStr.split(' ')[1].split(':')[0], 10) || 0;
    const w = nearestWeatherSlot(pt.dt);
    const aqiInfo = computeAqiFromWeatherApi(pt.components);

    const existingHours = dayMap.get(dateStr);
    if (!existingHours.some((h) => h.hour24 === hour24)) {
      existingHours.push({
        time: timeStr,
        hour24,
        label: formatHourLabel(timeStr),
        tempC: roundMetric(w.tempC, 1),
        feelsLikeC: roundMetric(w.feelsLikeC, 1),
        humidity: w.humidity,
        windKph: roundMetric(w.windKph, 1),
        precipMm: roundMetric(w.precipMm, 1),
        uv: hour24 >= 9 && hour24 <= 16 ? 5 : 1,
        condition: w.condition,
        aqi: aqiInfo.aqi,
        category: aqiInfo.category,
        tier: aqiInfo.tier,
        pollutants: normalizeOwmComponents(pt.components),
      });
    }
  }

  const forecastDays = Array.from(dayMap.entries()).map(([date, hours]) => {
    hours.sort((a, b) => a.hour24 - b.hour24);
    const windows = analyzeHourlyWindows(hours);
    const validPm25 = hours.map((h) => h.pollutants.pm25).filter((v) => v !== null);
    const validPm10 = hours.map((h) => h.pollutants.pm10).filter((v) => v !== null);
    const temps = hours.map((h) => h.tempC).filter((v) => typeof v === 'number');
    const winds = hours.map((h) => h.windKph).filter((v) => typeof v === 'number');
    const hums = hours.map((h) => h.humidity).filter((v) => typeof v === 'number');
    const precips = hours.map((h) => h.precipMm).filter((v) => typeof v === 'number');

    const dayAqi = windows.avgAqi;
    const dayCategory = getAqiCategory(dayAqi);
    let recommendedActivityLevel = 'Normal outdoor activity';
    if (dayAqi !== null) {
      if (dayAqi > 150) {
        recommendedActivityLevel = 'Prefer indoor workouts; limit prolonged outdoor exertion';
      } else if (dayAqi > 100) {
        recommendedActivityLevel = 'Light outdoor activity during lower-AQI window';
      } else if (dayAqi > 50) {
        recommendedActivityLevel = 'Moderate outdoor activity; sensitive groups pace exertion';
      } else {
        recommendedActivityLevel = 'Favorable for outdoor activities';
      }
    }

    return {
      date,
      aqi: dayAqi,
      category: dayCategory.category,
      tier: dayCategory.tier,
      maxAqi: windows.maxAqi,
      minAqi: windows.minAqi,
      avgPm25: validPm25.length
        ? roundMetric(validPm25.reduce((a, b) => a + b, 0) / validPm25.length, 1)
        : null,
      avgPm10: validPm10.length
        ? roundMetric(validPm10.reduce((a, b) => a + b, 0) / validPm10.length, 1)
        : null,
      bestWindow: windows.bestWindow,
      peakWindow: windows.peakWindow,
      recommendedActivityLevel,
      weather: {
        maxTempC: temps.length ? roundMetric(Math.max(...temps), 1) : roundMetric(currWeather.main?.temp_max, 1),
        minTempC: temps.length ? roundMetric(Math.min(...temps), 1) : roundMetric(currWeather.main?.temp_min, 1),
        avgTempC: temps.length
          ? roundMetric(temps.reduce((a, b) => a + b, 0) / temps.length, 1)
          : roundMetric(currWeather.main?.temp, 1),
        maxWindKph: winds.length ? roundMetric(Math.max(...winds), 1) : roundMetric((currWeather.wind?.speed ?? 0) * 3.6, 1),
        totalPrecipMm: precips.length ? roundMetric(precips.reduce((a, b) => a + b, 0), 1) : 0,
        avgHumidity: hums.length ? Math.round(hums.reduce((a, b) => a + b, 0) / hums.length) : currWeather.main?.humidity ?? 50,
        uv: 5,
        condition: hours[Math.floor(hours.length / 2)]?.condition || currCondText,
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

  return {
    meta: {
      source: 'OpenWeatherMap',
      lastUpdated,
      fetchedAt: new Date().toISOString(),
      hasAqiData: currentAqiInfo.aqi !== null,
    },
    location: {
      name: locName,
      region: resolvedRegion,
      country: locCountry,
      displayName,
      lat: currWeather.coord?.lat ?? targetLat,
      lon: currWeather.coord?.lon ?? targetLon,
      localtime: lastUpdated,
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
        tempC: roundMetric(currWeather.main?.temp, 1),
        feelsLikeC: roundMetric(currWeather.main?.feels_like, 1),
        humidity: currWeather.main?.humidity ?? 50,
        windKph: roundMetric((currWeather.wind?.speed ?? 0) * 3.6, 1) ?? 0,
        precipMm: roundMetric(currWeather.rain?.['1h'] ?? 0, 1) ?? 0,
        uv: 4,
        condition: currCondText,
      },
    },
    todayWindows: {
      bestWindow: forecastDays[0]?.bestWindow || null,
      peakWindow: forecastDays[0]?.peakWindow || null,
    },
    bestDayDate,
    forecastDays,
    alerts: [],
  };
}
