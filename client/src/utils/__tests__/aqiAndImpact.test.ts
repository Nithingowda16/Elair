import { describe, expect, it } from 'vitest';
import { formatForecastDate, formatTemp, getAqiVisuals } from '../aqi';
import { calculateLocalRoutineMetrics } from '../impact';
import type { AqiTier, EnvironmentalData } from '../../types';

const mockEnv: EnvironmentalData = {
  meta: {
    source: 'WeatherAPI',
    lastUpdated: '2026-11-28 08:30',
    fetchedAt: '2026-11-28T03:00:00Z',
    hasAqiData: true,
  },
  location: {
    name: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    displayName: 'Bengaluru, Karnataka, India',
    lat: 12.97,
    lon: 77.59,
    localtime: '2026-11-28 08:30',
  },
  current: {
    aqi: 142,
    category: 'Poor',
    tier: 'poor',
    guidance: 'Sensitive groups should reduce prolonged exertion.',
    dominantPollutant: 'PM2.5',
    estimatedFromBand: false,
    pollutants: {
      pm25: 52.0,
      pm10: 84.0,
      no2: 31.0,
      o3: 48.0,
      co: 410,
      so2: 9.0,
      usEpaIndex: 3,
      gbDefraIndex: 5,
    },
    weather: {
      tempC: 24,
      feelsLikeC: 24.5,
      humidity: 58,
      windKph: 11,
      precipMm: 0,
      uv: 4,
      condition: 'Partly cloudy',
    },
  },
  todayWindows: { bestWindow: null, peakWindow: null },
  bestDayDate: '2026-11-29',
  forecastDays: [],
  alerts: [],
};

describe('AQI and formatting utilities', () => {
  it('returns distinct accessible labels and tokens for every AQI tier', () => {
    const expected: Record<AqiTier, [string, number]> = {
      good: ['Good', 1],
      moderate: ['Moderate', 2],
      poor: ['Poor', 3],
      unhealthy: ['Unhealthy', 4],
      very_unhealthy: ['Very Unhealthy', 5],
      unknown: ['Unavailable', 0],
    };

    for (const [tier, [label, level]] of Object.entries(expected) as [AqiTier, [string, number]][]) {
      const visuals = getAqiVisuals(tier);
      expect(visuals.label).toBe(label);
      expect(visuals.levelNumber).toBe(level);
    }

    expect(getAqiVisuals('good', 'Fresh Air').label).toBe('Fresh Air');
  });

  it('converts temperature cleanly between Celsius and Fahrenheit and handles null/NaN', () => {
    expect(formatTemp(25, 'C')).toBe('25°C');
    expect(formatTemp(25, 'F')).toBe('77°F');
    expect(formatTemp(0, 'F')).toBe('32°F');
    expect(formatTemp(-5, 'C')).toBe('-5°C');
    expect(formatTemp(null, 'C')).toBe('—');
    expect(formatTemp(undefined, 'F')).toBe('—');
    expect(formatTemp(Number.NaN, 'C')).toBe('—');
  });

  it('formats day labels cleanly including future and invalid dates', () => {
    expect(formatForecastDate('2026-11-28', 0)).toBe('Today');
    expect(formatForecastDate('2026-11-29', 1)).toBe('Tomorrow');
    expect(formatForecastDate('2026-12-01', 2).length).toBeGreaterThan(3);
    expect(formatForecastDate('invalid-date', 3)).toBe('invalid-date');
  });
});

describe('Impact simulator estimation model', () => {
  it('shows lower estimated relative exposure for Metro + Indoors vs Motorcycle + Outdoors', () => {
    const current = calculateLocalRoutineMetrics(mockEnv, {
      transport: 'Motorcycle',
      exerciseLocation: 'Outdoors',
      outdoorMinutes: 120,
      windowVentilation: 'Open during peak hours',
    });
    const recommended = calculateLocalRoutineMetrics(mockEnv, {
      transport: 'Metro',
      exerciseLocation: 'Indoors',
      outdoorMinutes: 45,
      windowVentilation: 'Timed off-peak ventilation',
    });

    expect(recommended.exposureIndex).toBeLessThan(current.exposureIndex);
    expect(recommended.emissionScore).toBeLessThan(current.emissionScore);
    expect(current.exposureLevel).toBe('High');
    expect(recommended.exposureLevel).toBe('Low');
  });

  it('falls back safely when envData is null and classifies Walking emissions as Minimal', () => {
    const metrics = calculateLocalRoutineMetrics(null, {
      transport: 'Walking',
      exerciseLocation: 'Indoors',
      outdoorMinutes: 30,
      windowVentilation: 'Timed off-peak ventilation',
    });
    expect(metrics.exposureIndex).toBeGreaterThan(0);
    expect(metrics.emissionScore).toBe(0);
    expect(metrics.emissionLevel).toBe('Minimal');
  });
});
