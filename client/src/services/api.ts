import type {
  AssistantMessage,
  AuthUser,
  DailyPlanResponse,
  EnvironmentalData,
  HealthStatus,
  ImpactResponse,
  LocationSelection,
  RoutineConfig,
  SearchLocationItem,
  UserProfile,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export class ApiClientError extends Error {
  code: string;
  retryable: boolean;
  status: number;

  constructor(message: string, code = 'API_ERROR', retryable = true, status = 500) {
    super(message);
    this.code = code;
    this.retryable = retryable;
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new ApiClientError(
      'Unable to connect to the Elair server. Please check that the backend is running and try again.',
      'NETWORK_ERROR',
      true,
      0
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errObj = payload?.error;
    throw new ApiClientError(
      errObj?.message || 'We could not complete your request right now. Please try again.',
      errObj?.code || 'REQUEST_FAILED',
      errObj?.retryable ?? response.status >= 500,
      response.status
    );
  }

  return payload as T;
}

export function fetchHealth(): Promise<HealthStatus> {
  return requestJson<HealthStatus>('/api/health');
}

export function registerApi(payload: {
  name: string;
  email: string;
  password: string;
  defaultCity?: string;
  location?: LocationSelection;
}): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginApi(payload: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutApi(): Promise<void> {
  return requestJson('/api/auth/logout', { method: 'POST' });
}

export function fetchMeApi(): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/me');
}

export function saveUserPreferencesApi(payload: {
  location?: LocationSelection;
  profile?: UserProfile;
  tempUnit?: 'C' | 'F';
}): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/preferences', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function updateAccountApi(payload: {
  name?: string;
  email?: string;
  phone?: string | null;
  avatarUrl?: string | null;
}): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/account', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function clearUserDbDataApi(): Promise<{ user: AuthUser }> {
  return requestJson<{ user: AuthUser }>('/api/auth/data', {
    method: 'DELETE',
  });
}

export function searchLocationsApi(query: string): Promise<{ results: SearchLocationItem[] }> {
  return requestJson(`/api/weather/search?q=${encodeURIComponent(query)}`);
}

export function fetchForecastApi(location: LocationSelection): Promise<EnvironmentalData> {
  const params = new URLSearchParams();
  if (location.lat !== undefined && location.lon !== undefined) {
    params.set('lat', String(location.lat));
    params.set('lon', String(location.lon));
  } else if (location.q) {
    params.set('q', location.q);
  }
  return requestJson<EnvironmentalData>(`/api/weather/forecast?${params.toString()}`);
}

export function fetchLatestSnapshotApi(): Promise<{ snapshot: EnvironmentalData | null }> {
  return requestJson<{ snapshot: EnvironmentalData | null }>('/api/weather/latest');
}

export function fetchLatestPlanApi(): Promise<{ planData: DailyPlanResponse | null }> {
  return requestJson<{ planData: DailyPlanResponse | null }>('/api/ai/plan/latest');
}

export function generateDailyPlanApi(
  location: LocationSelection,
  profile: UserProfile,
  forceRefresh = false
): Promise<DailyPlanResponse> {
  return requestJson<DailyPlanResponse>('/api/ai/plan', {
    method: 'POST',
    body: JSON.stringify({
      location: {
        q: location.q,
        lat: location.lat,
        lon: location.lon,
      },
      profile,
      forceRefresh,
    }),
  });
}

export function fetchChatHistoryApi(): Promise<{
  history: {
    id: string;
    locationName: string;
    question: string;
    reply: NonNullable<AssistantMessage['reply']>;
    model: string;
    lastUpdated: string;
    createdAt: string;
  }[];
}> {
  return requestJson('/api/ai/chat/history');
}

export function askAssistantApi(
  location: LocationSelection,
  profile: UserProfile,
  message: string,
  history: AssistantMessage[]
): Promise<{
  id: string;
  aiMeta: { mode: 'gemini'; model: string; generatedAt: string };
  reply: NonNullable<AssistantMessage['reply']>;
  weatherMeta: EnvironmentalData['meta'];
}> {
  const compactHistory = history
    .filter((m) => m.question || m.reply)
    .slice(-6)
    .map((m) => ({
      role: m.role,
      text: m.role === 'user' ? m.question || '' : m.reply?.answer || '',
    }));

  return requestJson('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      location: {
        q: location.q,
        lat: location.lat,
        lon: location.lon,
      },
      profile,
      message,
      history: compactHistory,
    }),
  });
}

export function fetchLatestImpactApi(): Promise<{
  impact: {
    locationName: string;
    currentRoutine: RoutineConfig;
    recommendedRoutine: RoutineConfig;
    comparisonMetrics: ImpactResponse['comparisonMetrics'];
    analysis: ImpactResponse['analysis'];
    createdAt: string;
  } | null;
}> {
  return requestJson('/api/ai/impact/latest');
}

export function analyzeImpactApi(
  location: LocationSelection,
  profile: UserProfile,
  currentRoutine: RoutineConfig,
  recommendedRoutine: RoutineConfig
): Promise<ImpactResponse> {
  return requestJson<ImpactResponse>('/api/ai/impact', {
    method: 'POST',
    body: JSON.stringify({
      location: {
        q: location.q,
        lat: location.lat,
        lon: location.lon,
      },
      profile,
      currentRoutine,
      recommendedRoutine,
    }),
  });
}
