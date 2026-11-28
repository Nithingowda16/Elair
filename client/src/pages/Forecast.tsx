import { useState } from 'react';
import { CheckCircle2, Droplets, Wind, Sun } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { EmptyLocationState } from '../components/EmptyLocationState';
import { DashboardSkeleton } from '../components/LoadingState';
import { ErrorBanner } from '../components/ErrorBanner';
import { ForecastChart } from '../components/ForecastChart';
import { formatForecastDate, formatTemp, getAqiVisuals } from '../utils/aqi';

export function Forecast() {
  const { location, envData, weatherLoading, weatherError, tempUnit, refreshWeather } =
    useAirAware();
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  if (!location) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <EmptyLocationState description="Select a city or location to inspect the 3-day air quality and weather forecast." />
      </div>
    );
  }

  const bestDay = envData?.forecastDays.find((d) => d.date === envData.bestDayDate) || envData?.forecastDays[0];
  const bestDayIdx = envData?.forecastDays.findIndex((d) => d.date === bestDay?.date) ?? 0;
  const activeDay = envData?.forecastDays[selectedDayIdx] || envData?.forecastDays[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            3-Day Air Quality Forecast
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Compare upcoming pollutant levels and weather conditions for {envData?.location.displayName || location.label}.
          </p>
        </div>
      </div>

      {weatherError && <ErrorBanner error={weatherError} onRetry={() => void refreshWeather()} />}
      {weatherLoading && !envData && <DashboardSkeleton />}

      {envData && (
        <>
          {bestDay && (
            <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-blue-600 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
                      Which day is better for outdoor activities?
                    </p>
                    <p className="mt-1 text-base font-semibold text-gray-900">
                      {formatForecastDate(bestDay.date, bestDayIdx)} ({bestDay.date}) has the lowest projected average AQI (
                      <span className="tabular-nums">{bestDay.aqi ?? '—'}</span> · {bestDay.category}).
                    </p>
                    <p className="mt-0.5 text-xs text-gray-700">
                      Best daytime window:{' '}
                      {bestDay.bestWindow
                        ? `${bestDay.bestWindow.startLabel} – ${bestDay.bestWindow.endLabel} (Avg AQI ${bestDay.bestWindow.avgAqi})`
                        : 'Check hourly breakdown below'}
                      .
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {envData.forecastDays.map((day, idx) => {
              const visuals = getAqiVisuals(day.tier, day.category);
              const isBest = day.date === envData.bestDayDate;
              const isSelected = idx === selectedDayIdx;

              return (
                <article
                  key={day.date}
                  className={`surface-card p-5 flex flex-col justify-between transition-colors ${
                    isSelected ? 'border-blue-600 ring-1 ring-blue-600' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-semibold text-gray-900">
                          {formatForecastDate(day.date, idx)}
                        </p>
                        <p className="text-xs text-gray-500 tabular-nums">{day.date}</p>
                      </div>
                      {isBest && (
                        <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-800">
                          Best Outdoor Day
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-baseline gap-3">
                      <span className="text-3xl font-bold text-gray-900 tabular-nums">
                        {day.aqi ?? '—'}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${visuals.badgeBg} ${visuals.badgeText} ${visuals.badgeBorder}`}
                      >
                        {visuals.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500 tabular-nums">
                      Hourly range: {day.minAqi ?? '—'} – {day.maxAqi ?? '—'} AQI
                    </p>

                    <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-lg border border-gray-200 px-3 py-2">
                        <dt className="text-gray-500">Avg PM2.5</dt>
                        <dd className="mt-0.5 font-semibold text-gray-900 tabular-nums">
                          {day.avgPm25 !== null ? `${day.avgPm25} µg/m³` : '—'}
                        </dd>
                      </div>
                      <div className="rounded-lg border border-gray-200 px-3 py-2">
                        <dt className="text-gray-500">Avg PM10</dt>
                        <dd className="mt-0.5 font-semibold text-gray-900 tabular-nums">
                          {day.avgPm10 !== null ? `${day.avgPm10} µg/m³` : '—'}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 rounded-lg bg-gray-50 px-3.5 py-3 text-xs text-gray-700 space-y-1.5">
                      <div className="flex items-center justify-between font-medium text-gray-900">
                        <span>{day.weather.condition}</span>
                        <span className="tabular-nums">
                          {formatTemp(day.weather.minTempC, tempUnit)} / {formatTemp(day.weather.maxTempC, tempUnit)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-600">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Wind className="h-3 w-3" aria-hidden="true" />
                          {day.weather.maxWindKph} km/h
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Droplets className="h-3 w-3" aria-hidden="true" />
                          {day.weather.avgHumidity}%
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Sun className="h-3 w-3" aria-hidden="true" />
                          UV {day.weather.uv}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 text-xs">
                      <div>
                        <span className="font-semibold text-gray-700">Best outdoor period: </span>
                        <span className="text-gray-900">
                          {day.bestWindow
                            ? `${day.bestWindow.startLabel} – ${day.bestWindow.endLabel} (~${day.bestWindow.avgAqi} AQI)`
                            : 'Unavailable'}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-gray-700">Recommended activity: </span>
                        <span className="text-gray-700">{day.recommendedActivityLevel}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`mt-5 w-full ${isSelected ? 'btn-primary' : 'btn-secondary'} text-xs py-2`}
                  >
                    {isSelected ? 'Showing Hourly Breakdown' : 'Inspect Hourly Breakdown'}
                  </button>
                </article>
              );
            })}
          </div>

          {activeDay && (
            <ForecastChart
              hours={activeDay.hours}
              bestWindow={activeDay.bestWindow}
              peakWindow={activeDay.peakWindow}
              title={`Hourly Breakdown · ${formatForecastDate(activeDay.date, selectedDayIdx)} (${activeDay.date})`}
            />
          )}
        </>
      )}
    </div>
  );
}
