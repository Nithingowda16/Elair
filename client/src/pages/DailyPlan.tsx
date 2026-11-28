import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, TrainFront, Home, Settings2, Clock } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { EmptyLocationState } from '../components/EmptyLocationState';
import { AIAnalyzingLoader, SkeletonCard } from '../components/LoadingState';
import { ErrorBanner } from '../components/ErrorBanner';
import { DataOriginBadge } from '../components/DataOriginBadge';
import { RecommendationCard } from '../components/RecommendationCard';

export function DailyPlan() {
  const {
    location,
    profile,
    envData,
    planData,
    planLoading,
    planError,
    weatherError,
    refreshWeather,
    generatePlan,
  } = useAirAware();

  useEffect(() => {
    if (location && envData && !planData && !planLoading && !planError) {
      void generatePlan();
    }
  }, [location, envData, planData, planLoading, planError, generatePlan]);

  if (!location) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <EmptyLocationState description="Select your location and routine profile to generate a personalized AI daily plan." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Your AI-Powered Day
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Personalized schedule for {envData?.location.displayName || location.label} tailored to your routine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/setup#profile" className="btn-secondary text-xs py-2 px-3.5">
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Profile
          </Link>
          <button
            type="button"
            disabled={planLoading}
            onClick={() => void generatePlan({ forceRefresh: true })}
            className="btn-primary text-xs py-2 px-3.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${planLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Regenerate Plan
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-gray-500">Profile:</span>
        <span className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-gray-700">
          {profile.ageGroup}
        </span>
        <span className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-gray-700">
          Commute: {profile.transport}
        </span>
        <span className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-gray-700">
          Exposure: {profile.outdoorExposure}
        </span>
        <span className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-gray-700">
          Activities: {profile.activities.join(', ')}
        </span>
      </div>

      {weatherError && <ErrorBanner error={weatherError} onRetry={() => void refreshWeather()} />}
      {planError && (
        <ErrorBanner
          title="Unable to generate AI daily plan"
          error={planError}
          onRetry={() => void generatePlan({ forceRefresh: true })}
        />
      )}

      {planLoading && (
        <div className="space-y-4">
          <AIAnalyzingLoader message="Analyzing your environment..." />
          <SkeletonCard rows={4} />
          <SkeletonCard rows={4} />
        </div>
      )}

      {planData && !planLoading && (
        <div className="space-y-8">
          <section className="surface-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <DataOriginBadge origin="gemini" />
              </div>
              <span className="text-xs text-gray-500">
                Risk level: <strong className="text-gray-900">{planData.plan.risk_level}</strong>
              </span>
            </div>

            <p className="text-sm text-gray-800 leading-relaxed">{planData.plan.air_quality_summary}</p>

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
              <div className="rounded-xl border border-green-200 bg-green-50/60 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-green-900">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Best Outdoor Windows
                </p>
                {planData.plan.best_outdoor_times.length > 0 ? (
                  <ul className="mt-2 space-y-1.5 text-xs text-green-950">
                    {planData.plan.best_outdoor_times.map((w, idx) => (
                      <li key={idx}>
                        <strong>{w.window}</strong> ({w.aqi_range}) — {w.reason}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-green-900">Check hourly chart for lower-AQI windows.</p>
                )}
              </div>

              <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-900">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Periods to Minimize Exposure
                </p>
                {planData.plan.avoid_times.length > 0 ? (
                  <ul className="mt-2 space-y-1.5 text-xs text-orange-950">
                    {planData.plan.avoid_times.map((w, idx) => (
                      <li key={idx}>
                        <strong>{w.window}</strong> ({w.aqi_range}) — {w.reason}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-orange-900">No acute peak period identified.</p>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby="timeline-heading" className="space-y-4">
            <h2 id="timeline-heading" className="text-lg font-semibold text-gray-900">
              Chronological Daily Schedule
            </h2>
            <div className="space-y-4">
              {planData.plan.daily_recommendations.map((rec, idx) => (
                <RecommendationCard
                  key={idx}
                  time={rec.time}
                  title={rec.title}
                  category={rec.category}
                  what={rec.what}
                  why={rec.why}
                  environmentalContext={rec.environmental_context}
                />
              ))}
            </div>
          </section>

          <section aria-labelledby="transport-heading" className="space-y-4">
            <div className="flex items-center gap-2">
              <TrainFront className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2 id="transport-heading" className="text-lg font-semibold text-gray-900">
                Sustainable Transportation Alternatives
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {planData.plan.transport_alternatives.map((alt, idx) => (
                <div key={idx} className="surface-card p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md border border-gray-200 px-2 py-0.5 text-gray-600">
                      Current: {alt.current_mode}
                    </span>
                    <span className="text-gray-400">→</span>
                    <span className="rounded-md bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
                      Suggested: {alt.recommended_mode}
                    </span>
                  </div>
                  <p className="text-sm text-gray-800 leading-relaxed">{alt.rationale}</p>
                  <p className="text-xs text-gray-500">{alt.emission_note}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="indoor-heading" className="space-y-4">
            <div className="flex items-center gap-2">
              <Home className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2 id="indoor-heading" className="text-lg font-semibold text-gray-900">
                Indoor Air-Quality Guidance
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {planData.plan.indoor_recommendations.map((rec, idx) => (
                <RecommendationCard
                  key={idx}
                  title={rec.title}
                  what={rec.action}
                  why={rec.why}
                  environmentalContext={rec.environmental_context}
                />
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-blue-50/50 p-5 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
              How these adjustments help
            </p>
            <p className="text-sm text-gray-800 leading-relaxed">{planData.plan.impact_explanation}</p>
            <p className="text-xs text-gray-600 pt-1">{planData.plan.disclaimer}</p>
          </section>
        </div>
      )}
    </div>
  );
}
