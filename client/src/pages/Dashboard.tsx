import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, ArrowRight, Sparkles, GitCompare, CloudSun, MessageSquare, MapPin } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { EmptyLocationState } from '../components/EmptyLocationState';
import { DashboardSkeleton, AIAnalyzingLoader } from '../components/LoadingState';
import { ErrorBanner } from '../components/ErrorBanner';
import { DataOriginBadge } from '../components/DataOriginBadge';
import { AlertsPanel } from '../components/AlertsPanel';
import { AQICard } from '../components/AQICard';
import { PollutantCard } from '../components/PollutantCard';
import { WeatherCard } from '../components/WeatherCard';
import { ForecastChart } from '../components/ForecastChart';
import { formatForecastDate, getAqiVisuals } from '../utils/aqi';

export function Dashboard() {
  const {
    user,
    location,
    profile,
    envData,
    planData,
    weatherLoading,
    weatherError,
    planLoading,
    planError,
    refreshWeather,
    generatePlan,
  } = useAirAware();

  // Auto-generate personalized AI guidance once environmental data is loaded (guarded by !planError)
  useEffect(() => {
    if (location && envData && !planData && !planLoading && !planError) {
      void generatePlan();
    }
  }, [location, envData, planData, planLoading, planError, generatePlan]);

  if (!location && !envData && !weatherLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <EmptyLocationState />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Today&apos;s Air Quality
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {user ? `Signed in as ${user.name} · ` : ''}
            Current air-quality conditions paired with personalized guidance for your routine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/setup" className="btn-secondary text-xs py-2 px-3.5">
            <MapPin className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
            Change Location
          </Link>
          <button
            type="button"
            disabled={weatherLoading}
            onClick={() => void refreshWeather()}
            className="btn-secondary text-xs py-2 px-3.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh Data
          </button>
          <Link to="/assistant" className="btn-primary text-xs py-2 px-3.5">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Ask AI
          </Link>
        </div>
      </div>

      {weatherError && <ErrorBanner error={weatherError} onRetry={() => void refreshWeather()} />}

      {weatherLoading && !envData && <DashboardSkeleton />}

      {envData && (
        <>
          {/* 1. Active alerts */}
          <AlertsPanel alerts={envData.alerts} />

          {/* 2. Primary row: Current AQI + Main AI Recommendation */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <AQICard />
            </div>

            <div className="lg:col-span-7 flex flex-col gap-6">
              {planLoading && !planData ? (
                <AIAnalyzingLoader message="Analyzing your environment..." />
              ) : planError && !planData ? (
                <ErrorBanner
                  title="Unable to generate AI recommendation"
                  error={planError}
                  onRetry={() => void generatePlan({ forceRefresh: true })}
                />
              ) : planData ? (
                <section
                  aria-labelledby="main-rec-heading"
                  className="surface-card flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 id="main-rec-heading" className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Main AI Recommendation
                      </h2>
                      <DataOriginBadge origin="gemini" />
                    </div>

                    <h3 className="mt-3 text-xl font-semibold text-gray-900">
                      {planData.plan.main_recommendation.title}
                    </h3>
                    <p className="mt-2 text-sm text-gray-800 leading-relaxed">
                      {planData.plan.main_recommendation.action}
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-gray-200 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Why?</p>
                        <p className="mt-1 text-xs text-gray-700 leading-relaxed">
                          {planData.plan.main_recommendation.why}
                        </p>
                      </div>
                      <div className="rounded-lg bg-blue-50/70 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                          Environmental context
                        </p>
                        <p className="mt-1 text-xs text-blue-950 leading-relaxed">
                          {planData.plan.main_recommendation.environmental_context}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <span className="text-xs text-gray-500">
                      Tailored for {profile.ageGroup} · {profile.transport} · {profile.outdoorExposure} exposure
                    </span>
                    <Link
                      to="/daily-plan"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      View full daily plan
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </section>
              ) : (
                <div className="surface-card p-6 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Generate personalized guidance</p>
                    <p className="mt-1 text-xs text-gray-600">
                      Combine today&apos;s WeatherAPI metrics with your lifestyle profile.
                    </p>
                  </div>
                  <button type="button" onClick={() => void generatePlan()} className="btn-primary text-xs">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Generate My Plan
                  </button>
                </div>
              )}

              {/* Current Pollutants */}
              <PollutantCard pollutants={envData.current.pollutants} />
            </div>
          </div>

          {/* 3. Hourly Air-Quality Forecast */}
          {envData.forecastDays[0] && (
            <ForecastChart
              hours={envData.forecastDays[0].hours}
              bestWindow={envData.todayWindows.bestWindow}
              peakWindow={envData.todayWindows.peakWindow}
            />
          )}

          {/* 4. Weather + Routine & Impact Previews */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <WeatherCard weather={envData.current.weather} />
            </div>

            <div className="lg:col-span-6 space-y-6">
              <section aria-labelledby="routine-preview-heading" className="surface-card p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 id="routine-preview-heading" className="text-sm font-semibold text-gray-900">
                    Personalized Routine Preview
                  </h2>
                  <Link to="/daily-plan" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                    Open Daily Plan
                  </Link>
                </div>
                {planData?.plan.daily_recommendations ? (
                  <ul className="mt-4 divide-y divide-gray-100">
                    {planData.plan.daily_recommendations.slice(0, 3).map((rec, idx) => (
                      <li key={idx} className="py-2.5 flex items-start gap-3">
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                          {rec.time}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{rec.title}</p>
                          <p className="text-xs text-gray-600 mt-0.5">{rec.what}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs text-gray-600">
                    {planLoading
                      ? 'Generating routine steps...'
                      : 'Configure Gemini API key or open Daily Plan to generate your schedule.'}
                  </p>
                )}
              </section>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Link
                  to="/impact"
                  className="surface-card p-5 hover:border-blue-300 transition-colors block"
                >
                  <div className="flex items-center gap-2 text-blue-600">
                    <GitCompare className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-semibold uppercase tracking-wide">Impact Simulator</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-gray-900">Compare Your Routine</p>
                  <p className="mt-1 text-xs text-gray-600">
                    Simulate estimated relative exposure changes across commute and exercise options.
                  </p>
                </Link>

                <Link
                  to="/forecast"
                  className="surface-card p-5 hover:border-blue-300 transition-colors block"
                >
                  <div className="flex items-center gap-2 text-blue-600">
                    <CloudSun className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-semibold uppercase tracking-wide">3-Day Outlook</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-gray-900">
                    {envData.forecastDays.length}-Day AQI Forecast
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    {envData.forecastDays.map((d, i) => {
                      const v = getAqiVisuals(d.tier, d.category);
                      return (
                        <span
                          key={d.date}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums ${v.badgeBg} ${v.badgeText} ${v.badgeBorder}`}
                        >
                          {formatForecastDate(d.date, i).slice(0, 3)}: {d.aqi ?? '—'}
                        </span>
                      );
                    })}
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
