import { useEffect, useMemo, useState } from 'react';
import { Loader2, GitCompare } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { EmptyLocationState } from '../components/EmptyLocationState';
import { ImpactComparison } from '../components/ImpactComparison';
import { DataOriginBadge } from '../components/DataOriginBadge';
import { ErrorBanner } from '../components/ErrorBanner';
import { AIAnalyzingLoader } from '../components/LoadingState';
import { analyzeImpactApi, ApiClientError, fetchLatestImpactApi } from '../services/api';
import { calculateLocalRoutineMetrics } from '../utils/impact';
import type { ImpactResponse, RoutineConfig, TransportMode } from '../types';

const TRANSPORT_OPTIONS: TransportMode[] = [
  'Motorcycle',
  'Car',
  'Cab',
  'Bicycle',
  'Walking',
  'Carpool',
  'Bus',
  'Metro',
];

const VENTILATION_OPTIONS: RoutineConfig['windowVentilation'][] = [
  'Open during peak hours',
  'Open all day',
  'Timed off-peak ventilation',
];

export function Impact() {
  const { location, profile, envData } = useAirAware();

  const [currentRoutine, setCurrentRoutine] = useState<RoutineConfig>(() => ({
    transport: profile.transport === 'Metro' ? 'Motorcycle' : profile.transport,
    exerciseLocation: 'Outdoors',
    outdoorMinutes: 120,
    windowVentilation: 'Open during peak hours',
  }));

  const [recommendedRoutine, setRecommendedRoutine] = useState<RoutineConfig>(() => ({
    transport: 'Metro',
    exerciseLocation: 'Indoors',
    outdoorMinutes: 45,
    windowVentilation: 'Timed off-peak ventilation',
  }));

  const [impactResult, setImpactResult] = useState<ImpactResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiClientError | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchLatestImpactApi()
      .then((res) => {
        if (!mounted || !res.impact) return;
        setCurrentRoutine(res.impact.currentRoutine);
        setRecommendedRoutine(res.impact.recommendedRoutine);
        setImpactResult({
          comparisonMetrics: res.impact.comparisonMetrics,
          aiMeta: { mode: 'gemini', model: 'saved-neon-db', generatedAt: res.impact.createdAt },
          analysis: res.impact.analysis,
        });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const localCurrent = useMemo(
    () => calculateLocalRoutineMetrics(envData, currentRoutine),
    [envData, currentRoutine]
  );
  const localRecommended = useMemo(
    () => calculateLocalRoutineMetrics(envData, recommendedRoutine),
    [envData, recommendedRoutine]
  );

  if (!location) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <EmptyLocationState description="Select a location first so the Impact Simulator can anchor comparisons in local air-quality conditions." />
      </div>
    );
  }

  const handleCompare = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeImpactApi(location, profile, currentRoutine, recommendedRoutine);
      setImpactResult(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err
          : new ApiClientError('Could not run routine comparison right now. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Compare Your Routine
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Side-by-side simulation showing how commute, exercise setting, and ventilation timing affect estimated relative exposure in {envData?.location.name || location.label}.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleCompare()}
          className="inline-flex shrink-0 whitespace-nowrap items-center justify-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-900 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer self-start sm:self-auto"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Analyzing...
            </>
          ) : (
            <>
              <GitCompare className="h-4 w-4" aria-hidden="true" />
              Compare Routines
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section aria-labelledby="current-routine-heading" className="surface-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h2 id="current-routine-heading" className="text-base font-semibold text-gray-900">
              Current Routine
            </h2>
            <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-800">
              Baseline
            </span>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label htmlFor="curr-transport" className="block text-xs font-medium text-gray-700 mb-1">
                Commute Mode
              </label>
              <select
                id="curr-transport"
                value={currentRoutine.transport}
                onChange={(e) =>
                  setCurrentRoutine((r) => ({ ...r, transport: e.target.value as TransportMode }))
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
              >
                {TRANSPORT_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-gray-700 mb-1.5">Exercise Setting</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Outdoors', 'Indoors'] as const).map((setting) => (
                  <button
                    key={setting}
                    type="button"
                    onClick={() => setCurrentRoutine((r) => ({ ...r, exerciseLocation: setting }))}
                    className={`rounded-full border px-3 py-2 text-xs font-medium cursor-pointer ${
                      currentRoutine.exerciseLocation === setting
                        ? 'border-gray-900 bg-gray-900 text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {setting}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="curr-minutes" className="font-medium text-gray-700">
                  Daily Outdoor Time
                </label>
                <span className="font-semibold text-gray-900 tabular-nums">
                  {currentRoutine.outdoorMinutes} min
                </span>
              </div>
              <input
                id="curr-minutes"
                type="range"
                min={15}
                max={240}
                step={15}
                value={currentRoutine.outdoorMinutes}
                onChange={(e) =>
                  setCurrentRoutine((r) => ({ ...r, outdoorMinutes: Number(e.target.value) }))
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <label htmlFor="curr-vent" className="block text-xs font-medium text-gray-700 mb-1">
                Home Ventilation Habit
              </label>
              <select
                id="curr-vent"
                value={currentRoutine.windowVentilation}
                onChange={(e) =>
                  setCurrentRoutine((r) => ({
                    ...r,
                    windowVentilation: e.target.value as RoutineConfig['windowVentilation'],
                  }))
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
              >
                {VENTILATION_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="recommended-routine-heading"
          className="surface-card border-blue-200 bg-blue-50/20 p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-blue-100 pb-3">
            <h2 id="recommended-routine-heading" className="text-base font-semibold text-gray-900">
              AI Recommended Routine
            </h2>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              Lower-Exposure Target
            </span>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label htmlFor="rec-transport" className="block text-xs font-medium text-gray-700 mb-1">
                Commute Mode
              </label>
              <select
                id="rec-transport"
                value={recommendedRoutine.transport}
                onChange={(e) =>
                  setRecommendedRoutine((r) => ({ ...r, transport: e.target.value as TransportMode }))
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
              >
                {TRANSPORT_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-gray-700 mb-1.5">Exercise Setting</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Outdoors', 'Indoors'] as const).map((setting) => (
                  <button
                    key={setting}
                    type="button"
                    onClick={() => setRecommendedRoutine((r) => ({ ...r, exerciseLocation: setting }))}
                    className={`rounded-full border px-3 py-2 text-xs font-medium cursor-pointer ${
                      recommendedRoutine.exerciseLocation === setting
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {setting}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="rec-minutes" className="font-medium text-gray-700">
                  Daily Outdoor Time
                </label>
                <span className="font-semibold text-blue-700 tabular-nums">
                  {recommendedRoutine.outdoorMinutes} min
                </span>
              </div>
              <input
                id="rec-minutes"
                type="range"
                min={15}
                max={240}
                step={15}
                value={recommendedRoutine.outdoorMinutes}
                onChange={(e) =>
                  setRecommendedRoutine((r) => ({ ...r, outdoorMinutes: Number(e.target.value) }))
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <label htmlFor="rec-vent" className="block text-xs font-medium text-gray-700 mb-1">
                Home Ventilation Habit
              </label>
              <select
                id="rec-vent"
                value={recommendedRoutine.windowVentilation}
                onChange={(e) =>
                  setRecommendedRoutine((r) => ({
                    ...r,
                    windowVentilation: e.target.value as RoutineConfig['windowVentilation'],
                  }))
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
              >
                {VENTILATION_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
      </div>

      <ImpactComparison current={localCurrent} recommended={localRecommended} />

      {loading && <AIAnalyzingLoader message="Analyzing routine impact with Gemini..." />}

      {error && (
        <ErrorBanner
          title="Unable to generate AI routine comparison"
          error={error}
          onRetry={() => void handleCompare()}
        />
      )}

      {impactResult && !loading && (
        <section className="surface-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-gray-900">AI Routine Comparison Analysis</h2>
            <DataOriginBadge origin="gemini" />
          </div>
          <p className="text-sm text-gray-800 leading-relaxed">{impactResult.analysis.summary}</p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
            {impactResult.analysis.key_differences.map((diff, idx) => (
              <li key={idx}>{diff}</li>
            ))}
          </ul>
          <div className="rounded-lg bg-blue-50/70 px-4 py-3 text-xs text-blue-950">
            <strong>Practical next step:</strong> {impactResult.analysis.practical_next_step}
          </div>
          <p className="text-xs text-gray-500">{impactResult.analysis.disclaimer}</p>
        </section>
      )}

      <div className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-4 text-xs text-gray-600 leading-relaxed">
        <strong>About Estimated Relative Exposure:</strong> This simulator calculates an{' '}
        <em>estimated relative exposure</em> index from current WeatherAPI AQI conditions, typical commute
        enclosure factors, exercise breathing intensity, and ventilation habits. It is an educational
        application estimate — not a clinical measurement or guarantee of health outcomes.
      </div>
    </div>
  );
}
