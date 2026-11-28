// Standard US EPA AQI breakpoints (including 2024 PM2.5 update)
const POLLUTANT_BREAKPOINTS = {
  pm2_5: [
    [0.0, 9.0, 0, 50],
    [9.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 125.4, 151, 200],
    [125.5, 225.4, 201, 300],
    [225.5, 500.4, 301, 500],
  ],
  pm10: [
    [0, 54, 0, 50],
    [55, 154, 51, 100],
    [155, 254, 101, 150],
    [255, 354, 151, 200],
    [355, 424, 201, 300],
    [425, 604, 301, 500],
  ],
  o3_ppb: [
    [0, 54, 0, 50],
    [55, 70, 51, 100],
    [71, 85, 101, 150],
    [86, 105, 151, 200],
    [106, 200, 201, 300],
  ],
  no2_ppb: [
    [0, 53, 0, 50],
    [54, 100, 51, 100],
    [101, 360, 101, 150],
    [361, 649, 151, 200],
    [650, 1249, 201, 300],
    [1250, 2049, 301, 500],
  ],
  so2_ppb: [
    [0, 35, 0, 50],
    [36, 75, 51, 100],
    [76, 185, 101, 150],
    [186, 304, 151, 200],
    [305, 604, 201, 300],
    [605, 1004, 301, 500],
  ],
  co_ppm: [
    [0.0, 4.4, 0, 50],
    [4.5, 9.4, 51, 100],
    [9.5, 12.4, 101, 150],
    [12.5, 15.4, 151, 200],
    [15.5, 30.4, 201, 300],
    [30.5, 50.4, 301, 500],
  ],
};

function interpolateAqi(concentration, table) {
  if (typeof concentration !== 'number' || Number.isNaN(concentration) || concentration < 0) {
    return null;
  }
  const c = concentration;
  for (const [cLow, cHigh, iLow, iHigh] of table) {
    if (c <= cHigh) {
      const clamped = Math.max(cLow, c);
      return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (clamped - cLow) + iLow);
    }
  }
  return 500;
}

export function getAqiCategory(aqi) {
  if (aqi === null || aqi === undefined || Number.isNaN(aqi)) {
    return { category: 'Unavailable', tier: 'unknown', guidance: 'Air quality index unavailable.' };
  }
  if (aqi <= 50) {
    return {
      category: 'Good',
      tier: 'good',
      guidance: 'Air quality is generally satisfactory for normal outdoor activities.',
    };
  }
  if (aqi <= 100) {
    return {
      category: 'Moderate',
      tier: 'moderate',
      guidance: 'Acceptable air quality; unusually sensitive individuals may consider limiting prolonged exertion.',
    };
  }
  if (aqi <= 150) {
    return {
      category: 'Poor',
      tier: 'poor',
      guidance: 'Sensitive groups (children, seniors, active outdoor commuters) may experience irritation; consider reducing prolonged exertion.',
    };
  }
  if (aqi <= 200) {
    return {
      category: 'Unhealthy',
      tier: 'unhealthy',
      guidance: 'Elevated pollutant levels may affect everyone; consider moving strenuous outdoor exercise indoors.',
    };
  }
  if (aqi <= 300) {
    return {
      category: 'Very Unhealthy',
      tier: 'very_unhealthy',
      guidance: 'High pollution levels; consider minimizing outdoor activity and keeping indoor spaces filtered.',
    };
  }
  return {
    category: 'Very Unhealthy',
    tier: 'very_unhealthy',
    guidance: 'Severe pollution levels; avoid unnecessary outdoor exertion.',
  };
}

const US_EPA_BAND_MIDPOINTS = {
  1: 35,
  2: 75,
  3: 125,
  4: 175,
  5: 250,
  6: 350,
};

/**
 * Computes numerical US EPA AQI (0-500) from WeatherAPI air_quality fields (µg/m³).
 */
export function computeAqiFromWeatherApi(aq) {
  if (!aq || typeof aq !== 'object') {
    return {
      aqi: null,
      dominantPollutant: null,
      estimatedFromBand: false,
      ...getAqiCategory(null),
    };
  }

  const subIndices = [];

  if (typeof aq.pm2_5 === 'number') {
    const val = interpolateAqi(Number(aq.pm2_5.toFixed(1)), POLLUTANT_BREAKPOINTS.pm2_5);
    if (val !== null) subIndices.push({ pollutant: 'PM2.5', aqi: val });
  }
  if (typeof aq.pm10 === 'number') {
    const val = interpolateAqi(Math.round(aq.pm10), POLLUTANT_BREAKPOINTS.pm10);
    if (val !== null) subIndices.push({ pollutant: 'PM10', aqi: val });
  }
  if (typeof aq.o3 === 'number') {
    // 1 ppb O3 ≈ 1.962 µg/m³ at 25°C, 1 atm
    const o3Ppb = Math.round(aq.o3 / 1.962);
    const val = interpolateAqi(o3Ppb, POLLUTANT_BREAKPOINTS.o3_ppb);
    if (val !== null) subIndices.push({ pollutant: 'O3', aqi: val });
  }
  if (typeof aq.no2 === 'number') {
    // 1 ppb NO2 ≈ 1.88 µg/m³
    const no2Ppb = Math.round(aq.no2 / 1.88);
    const val = interpolateAqi(no2Ppb, POLLUTANT_BREAKPOINTS.no2_ppb);
    if (val !== null) subIndices.push({ pollutant: 'NO2', aqi: val });
  }
  if (typeof aq.so2 === 'number') {
    // 1 ppb SO2 ≈ 2.62 µg/m³
    const so2Ppb = Math.round(aq.so2 / 2.62);
    const val = interpolateAqi(so2Ppb, POLLUTANT_BREAKPOINTS.so2_ppb);
    if (val !== null) subIndices.push({ pollutant: 'SO2', aqi: val });
  }
  if (typeof aq.co === 'number') {
    // 1 ppm CO ≈ 1145 µg/m³
    const coPpm = Number((aq.co / 1145).toFixed(1));
    const val = interpolateAqi(coPpm, POLLUTANT_BREAKPOINTS.co_ppm);
    if (val !== null) subIndices.push({ pollutant: 'CO', aqi: val });
  }

  if (subIndices.length > 0) {
    subIndices.sort((a, b) => b.aqi - a.aqi);
    const top = subIndices[0];
    return {
      aqi: top.aqi,
      dominantPollutant: top.pollutant,
      estimatedFromBand: false,
      ...getAqiCategory(top.aqi),
    };
  }

  const band = aq['us-epa-index'];
  if (typeof band === 'number' && US_EPA_BAND_MIDPOINTS[band]) {
    const aqi = US_EPA_BAND_MIDPOINTS[band];
    return {
      aqi,
      dominantPollutant: 'EPA Band',
      estimatedFromBand: true,
      ...getAqiCategory(aqi),
    };
  }

  return {
    aqi: null,
    dominantPollutant: null,
    estimatedFromBand: false,
    ...getAqiCategory(null),
  };
}

export function formatHourLabel(isoTime) {
  const parts = String(isoTime).split(' ');
  const timePart = parts[1] || '00:00';
  const hour24 = Number.parseInt(timePart.split(':')[0], 10);
  if (Number.isNaN(hour24)) return timePart;
  if (hour24 === 0) return '12 AM';
  if (hour24 < 12) return `${hour24} AM`;
  if (hour24 === 12) return '12 PM';
  return `${hour24 - 12} PM`;
}

/**
 * Finds best 2-hour daytime outdoor window (06:00-21:00) and highest pollution 2-hour window.
 */
export function analyzeHourlyWindows(hours) {
  const valid = hours.filter((h) => typeof h.aqi === 'number');
  if (valid.length === 0) {
    return {
      bestWindow: null,
      peakWindow: null,
      avgAqi: null,
      maxAqi: null,
      minAqi: null,
    };
  }

  const daytime = valid.filter((h) => h.hour24 >= 6 && h.hour24 <= 21);
  const bestPool = daytime.length >= 2 ? daytime : valid;

  let bestWindow = null;
  if (bestPool.length >= 2) {
    let minAvg = Infinity;
    for (let i = 0; i < bestPool.length - 1; i++) {
      const avg = Math.round((bestPool[i].aqi + bestPool[i + 1].aqi) / 2);
      if (avg < minAvg) {
        minAvg = avg;
        bestWindow = {
          startLabel: bestPool[i].label,
          endLabel: formatNextHour(bestPool[i + 1].hour24),
          avgAqi: avg,
          category: getAqiCategory(avg).category,
        };
      }
    }
  } else {
    const only = bestPool[0];
    bestWindow = {
      startLabel: only.label,
      endLabel: formatNextHour(only.hour24),
      avgAqi: only.aqi,
      category: getAqiCategory(only.aqi).category,
    };
  }

  let peakWindow = null;
  if (valid.length >= 2) {
    let maxAvg = -1;
    for (let i = 0; i < valid.length - 1; i++) {
      const avg = Math.round((valid[i].aqi + valid[i + 1].aqi) / 2);
      if (avg > maxAvg) {
        maxAvg = avg;
        peakWindow = {
          startLabel: valid[i].label,
          endLabel: formatNextHour(valid[i + 1].hour24),
          avgAqi: avg,
          category: getAqiCategory(avg).category,
        };
      }
    }
  } else {
    const only = valid[0];
    peakWindow = {
      startLabel: only.label,
      endLabel: formatNextHour(only.hour24),
      avgAqi: only.aqi,
      category: getAqiCategory(only.aqi).category,
    };
  }

  const aqis = valid.map((h) => h.aqi);
  const avgAqi = Math.round(aqis.reduce((s, v) => s + v, 0) / aqis.length);

  return {
    bestWindow,
    peakWindow,
    avgAqi,
    maxAqi: Math.max(...aqis),
    minAqi: Math.min(...aqis),
  };
}

function formatNextHour(hour24) {
  const next = (hour24 + 1) % 24;
  if (next === 0) return '12 AM';
  if (next < 12) return `${next} AM`;
  if (next === 12) return '12 PM';
  return `${next - 12} PM`;
}
