export type AgeGroup = 'Child' | 'Adult' | 'Senior';

export type DailyActivity =
  | 'College'
  | 'Office'
  | 'Walking'
  | 'Running'
  | 'Cycling'
  | 'Outdoor sports'
  | 'Shopping'
  | 'Other';

export type TransportMode =
  | 'Walking'
  | 'Bicycle'
  | 'Motorcycle'
  | 'Car'
  | 'Bus'
  | 'Metro'
  | 'Cab'
  | 'Carpool';

export type ExposureLevel = 'Low' | 'Medium' | 'High';

export type TimePeriod =
  | 'Early Morning (5–8 AM)'
  | 'Morning (8–11 AM)'
  | 'Midday (11 AM–3 PM)'
  | 'Late Afternoon (3–6 PM)'
  | 'Evening (6–9 PM)'
  | 'Night (9 PM+)';

export interface UserProfile {
  ageGroup: AgeGroup;
  activities: DailyActivity[];
  transport: TransportMode;
  outdoorExposure: ExposureLevel;
  preferredTimes: TimePeriod[];
}

export interface LocationSelection {
  label: string;
  q?: string;
  lat?: number;
  lon?: number;
}

export interface SearchLocationItem {
  id: string | number;
  name: string;
  region: string;
  country: string;
  displayName: string;
  lat: number;
  lon: number;
}

export type AqiTier = 'good' | 'moderate' | 'poor' | 'unhealthy' | 'very_unhealthy' | 'unknown';

export interface Pollutants {
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  co: number | null;
  so2: number | null;
  usEpaIndex: number | null;
  gbDefraIndex: number | null;
}

export interface WeatherCurrent {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKph: number;
  precipMm: number;
  uv: number;
  condition: string;
}

export interface HourlyPoint {
  time: string;
  hour24: number;
  label: string;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKph: number;
  precipMm: number;
  uv: number;
  condition: string;
  aqi: number | null;
  category: string;
  tier: AqiTier;
  pollutants: Pollutants;
}

export interface TimeWindowSummary {
  startLabel: string;
  endLabel: string;
  avgAqi: number;
  category: string;
}

export interface ForecastDay {
  date: string;
  aqi: number | null;
  category: string;
  tier: AqiTier;
  maxAqi: number | null;
  minAqi: number | null;
  avgPm25: number | null;
  avgPm10: number | null;
  bestWindow: TimeWindowSummary | null;
  peakWindow: TimeWindowSummary | null;
  recommendedActivityLevel: string;
  weather: {
    maxTempC: number;
    minTempC: number;
    avgTempC: number;
    maxWindKph: number;
    totalPrecipMm: number;
    avgHumidity: number;
    uv: number;
    condition: string;
  };
  hours: HourlyPoint[];
}

export interface WeatherAlertItem {
  headline: string;
  severity: string;
  urgency: string;
  areas: string;
  category: string;
  event: string;
  description: string;
  instruction: string;
  effective: string;
  expires: string;
}

export interface EnvironmentalData {
  meta: {
    source: string;
    lastUpdated: string;
    fetchedAt: string;
    hasAqiData: boolean;
    cached?: boolean;
  };
  location: {
    name: string;
    region: string;
    country: string;
    displayName: string;
    lat: number;
    lon: number;
    localtime: string;
  };
  current: {
    aqi: number | null;
    category: string;
    tier: AqiTier;
    guidance: string;
    dominantPollutant: string | null;
    estimatedFromBand: boolean;
    pollutants: Pollutants;
    weather: WeatherCurrent;
  };
  todayWindows: {
    bestWindow: TimeWindowSummary | null;
    peakWindow: TimeWindowSummary | null;
  };
  bestDayDate: string | null;
  forecastDays: ForecastDay[];
  alerts: WeatherAlertItem[];
}

export interface DailyPlanResponse {
  aiMeta: {
    mode: 'gemini';
    model: string;
    cached?: boolean;
    generatedAt: string;
  };
  plan: {
    air_quality_summary: string;
    risk_level: string;
    main_recommendation: {
      title: string;
      action: string;
      why: string;
      environmental_context: string;
    };
    best_outdoor_times: { window: string; aqi_range: string; reason: string }[];
    avoid_times: { window: string; aqi_range: string; reason: string }[];
    daily_recommendations: {
      time: string;
      title: string;
      category: 'Activity' | 'Commute' | 'Indoor' | 'Exposure';
      what: string;
      why: string;
      environmental_context: string;
    }[];
    transport_alternatives: {
      current_mode: string;
      recommended_mode: string;
      rationale: string;
      emission_note: string;
    }[];
    indoor_recommendations: {
      title: string;
      action: string;
      why: string;
      environmental_context: string;
    }[];
    impact_explanation: string;
    disclaimer: string;
  };
}

export interface AssistantReplyPayload {
  headline: string;
  answer: string;
  key_metrics: { label: string; value: string }[];
  suggested_time: string;
  data_used: string[];
  disclaimer: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  question?: string;
  reply?: AssistantReplyPayload;
  aiMeta?: {
    mode: 'gemini';
    model: string;
    generatedAt: string;
  };
  lastUpdated?: string;
  error?: string;
}

export interface RoutineConfig {
  transport: TransportMode;
  exerciseLocation: 'Outdoors' | 'Indoors';
  outdoorMinutes: number;
  windowVentilation: 'Open during peak hours' | 'Open all day' | 'Timed off-peak ventilation';
}

export interface ImpactResponse {
  comparisonMetrics: {
    current: {
      exposureIndex: number;
      exposureLevel: string;
      emissionScore: number;
      emissionLevel: string;
      outdoorMinutes: number;
    };
    recommended: {
      exposureIndex: number;
      exposureLevel: string;
      emissionScore: number;
      emissionLevel: string;
      outdoorMinutes: number;
    };
    relativeDifferencePct: number;
    outdoorMinutesReduced: number;
  };
  aiMeta: {
    mode: 'gemini';
    model: string;
    generatedAt: string;
  };
  analysis: {
    summary: string;
    key_differences: string[];
    practical_next_step: string;
    disclaimer: string;
  };
}

export interface HealthStatus {
  status: string;
  integrations: {
    databaseConfigured: boolean;
    weatherApiConfigured: boolean;
    geminiConfigured: boolean;
  };
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  savedLocation: LocationSelection | null;
  profile: UserProfile;
  tempUnit: 'C' | 'F';
  createdAt: string;
}
