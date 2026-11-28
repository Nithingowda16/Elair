import { useEffect, useMemo, useState } from 'react';
import { Loader2, GitCompare } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { EmptyLocationState } from '../components/EmptyLocationState';
import { ImpactComparison } from '../components/ImpactComparison';
import { RoutineConfigCard } from '../components/RoutineConfigCard';
import { DataOriginBadge } from '../components/DataOriginBadge';
import { ErrorBanner } from '../components/ErrorBanner';
import { AIAnalyzingLoader } from '../components/LoadingState';
import { analyzeImpactApi, ApiClientError, fetchLatestImpactApi } from '../services/api';
import { calculateLocalRoutineMetrics } from '../utils/impact';
import type { ImpactResponse, RoutineConfig } from '../types';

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
        <RoutineConfigCard
          idPrefix="curr"
          title="Current Routine"
          badgeText="Baseline"
          variant="baseline"
          routine={currentRoutine}
          onChange={setCurrentRoutine}
        />
        <RoutineConfigCard
          idPrefix="rec"
          title="AI Recommended Routine"
          badgeText="Lower-Exposure Target"
          variant="recommended"
          routine={recommendedRoutine}
          onChange={setRecommendedRoutine}
        />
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
