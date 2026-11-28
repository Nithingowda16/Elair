import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  askAssistantApi,
  clearUserDbDataApi,
  fetchForecastApi,
  fetchHealth,
  loginApi,
  logoutApi,
  registerApi,
  searchLocationsApi,
  updateAccountApi,
} from '../api';
import type { AssistantMessage, UserProfile } from '../../types';

const sampleProfile: UserProfile = {
  ageGroup: 'Adult',
  activities: ['Office', 'Walking'],
  transport: 'Metro',
  outdoorExposure: 'Medium',
  preferredTimes: ['Morning (8–11 AM)'],
};

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('API client service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends requests with credentials and parses JSON responses', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse({
          status: 'ok',
          service: 'Elair API',
          timestamp: '2026-11-28T10:00:00Z',
          integrations: {
            databaseConfigured: true,
            weatherApiConfigured: true,
            geminiConfigured: true,
          },
        })
      );

    const health = await fetchHealth();
    expect(health.status).toBe('ok');
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({ credentials: 'include' })
    );
  });

  it('builds forecast query parameters for coordinates vs city search query', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockJsonResponse({}))
      .mockResolvedValueOnce(mockJsonResponse({}))
      .mockResolvedValueOnce(mockJsonResponse({ results: [] }));

    await fetchForecastApi({ label: 'Bengaluru', lat: 12.97, lon: 77.59 });
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/weather/forecast?lat=12.97&lon=77.59');

    await fetchForecastApi({ label: 'Bengaluru', q: 'Bengaluru, IN' });
    expect(fetchSpy.mock.calls[1][0]).toBe('/api/weather/forecast?q=Bengaluru%2C+IN');

    await searchLocationsApi('New Delhi');
    expect(fetchSpy.mock.calls[2][0]).toBe('/api/weather/search?q=New%20Delhi');
  });

  it('calls auth and account endpoints with expected HTTP methods and payloads', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(mockJsonResponse({ user: { id: 'u1', name: 'Nithin R' } }));

    await registerApi({ name: 'Nithin', email: 'n@example.com', password: 'Password123' });
    await loginApi({ email: 'n@example.com', password: 'Password123' });
    await updateAccountApi({ name: 'Nithin R', phone: '+91 9876543210' });
    await clearUserDbDataApi();
    await logoutApi();

    expect(fetchSpy.mock.calls[0][1]?.method).toBe('POST');
    expect(fetchSpy.mock.calls[1][0]).toBe('/api/auth/login');
    expect(fetchSpy.mock.calls[2][0]).toBe('/api/auth/account');
    expect(fetchSpy.mock.calls[2][1]?.method).toBe('PUT');
    expect(fetchSpy.mock.calls[3][0]).toBe('/api/auth/data');
    expect(fetchSpy.mock.calls[3][1]?.method).toBe('DELETE');
    expect(fetchSpy.mock.calls[4][0]).toBe('/api/auth/logout');
    expect(fetchSpy.mock.calls[4][1]?.method).toBe('POST');
  });

  it('compacts assistant chat history to the latest 6 messages', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockJsonResponse({}));
    const history: AssistantMessage[] = Array.from({ length: 8 }, (_, idx) => ({
      id: String(idx),
      role: idx % 2 === 0 ? 'user' : 'assistant',
      question: idx % 2 === 0 ? `Question ${idx}` : undefined,
      reply:
        idx % 2 === 1
          ? {
              headline: 'H',
              answer: `Answer ${idx}`,
              key_metrics: [],
              suggested_time: 'Morning',
              data_used: ['AQI'],
              disclaimer: 'Estimate only.',
            }
          : undefined,
      createdAt: '2026-11-28T10:00:00Z',
    }));

    await askAssistantApi({ label: 'Bengaluru', q: 'Bengaluru' }, sampleProfile, 'Next Q', history);

    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect(sentBody.history).toHaveLength(6);
    expect(sentBody.history[0].text).toBe('Question 2');
  });

  it('throws structured ApiClientError on network failure and server errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Failed to fetch'));
    await expect(fetchHealth()).rejects.toMatchObject({
      name: 'Error',
      code: 'NETWORK_ERROR',
      status: 0,
      retryable: true,
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      mockJsonResponse(
        { error: { code: 'UNAUTHORIZED', message: 'Please sign in.', retryable: false } },
        401
      )
    );
    try {
      await fetchHealth();
      expect.unreachable('Expected ApiClientError');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiClientError);
      const apiErr = err as ApiClientError;
      expect(apiErr.code).toBe('UNAUTHORIZED');
      expect(apiErr.status).toBe(401);
      expect(apiErr.retryable).toBe(false);
    }
  });
});
