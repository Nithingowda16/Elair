import { describe, expect, it } from 'vitest';
import { formatForecastDate, formatTemp, getAqiVisuals } from '../aqi';
import { calculateLocalRoutineMetrics } from '../impact';
import type { EnvironmentalData } from '../../types';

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
  it('returns distinct accessible labels and tokens per tier', () => {
    expect(getAqiVisuals('good').label).toBe('Good');
    expect(getAqiVisuals('poor').levelNumber).toBe(3);
    expect(getAqiVisuals('very_unhealthy').levelNumber).toBe(5);
  });

  it('converts temperature cleanly between Celsius and Fahrenheit', () => {
    expect(formatTemp(25, 'C')).toBe('25°C');
    expect(formatTemp(25, 'F')).toBe('77°F');
    expect(formatTemp(null, 'C')).toBe('—');
  });

  it('formats day labels cleanly', () => {
    expect(formatForecastDate('2026-11-28', 0)).toBe('Today');
    expect(formatForecastDate('2026-11-29', 1)).toBe('Tomorrow');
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
  });
});
