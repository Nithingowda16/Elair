import { useMemo, useState } from 'react';
import { getAqiVisuals } from '../utils/aqi';
import type { HourlyPoint, TimeWindowSummary } from '../types';
import { Table, BarChart3 } from 'lucide-react';

export function ForecastChart({
  hours,
  bestWindow,
  peakWindow,
  title = 'Hourly Air-Quality Forecast',
}: {
  hours: HourlyPoint[];
  bestWindow: TimeWindowSummary | null;
  peakWindow: TimeWindowSummary | null;
  title?: string;
}) {
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [showFullDay, setShowFullDay] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const displayHours = useMemo(() => {
    if (showFullDay) return hours;
    const daytime = hours.filter((h) => h.hour24 >= 6 && h.hour24 <= 22);
    return daytime.length >= 6 ? daytime : hours;
  }, [hours, showFullDay]);

  const maxAqi = useMemo(() => {
    const vals = displayHours.map((h) => h.aqi ?? 0);
    return Math.max(100, ...vals);
  }, [displayHours]);

  const activeHour = activeIndex !== null ? displayHours[activeIndex] : null;

  return (
    <section aria-labelledby="hourly-chart-heading" className="surface-card p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="hourly-chart-heading" className="text-base font-semibold text-gray-900">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Hourly AQI trajectory showing lower-pollution and peak periods
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFullDay((v) => !v)}
            className="rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            {showFullDay ? 'Daytime (6 AM–10 PM)' : 'Full 24 Hours'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'chart' ? 'table' : 'chart'))}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            {viewMode === 'chart' ? (
              <>
                <Table className="h-3.5 w-3.5" aria-hidden="true" />
                Table view
              </>
            ) : (
              <>
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                Chart view
              </>
            )}
          </button>
        </div>
      </div>

      {/* Better / Peak callouts */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-green-200 bg-green-50/70 px-3.5 py-2.5">
          <p className="text-xs font-medium text-green-900">Better time for outdoor activity</p>
          <p className="mt-0.5 text-sm font-semibold text-green-950 tabular-nums">
            {bestWindow ? `${bestWindow.startLabel} – ${bestWindow.endLabel} (Avg AQI ${bestWindow.avgAqi})` : 'Unavailable'}
          </p>
        </div>
        <div className="rounded-lg border border-orange-200 bg-orange-50/70 px-3.5 py-2.5">
          <p className="text-xs font-medium text-orange-900">Higher pollution period</p>
          <p className="mt-0.5 text-sm font-semibold text-orange-950 tabular-nums">
            {peakWindow ? `${peakWindow.startLabel} – ${peakWindow.endLabel} (Avg AQI ${peakWindow.avgAqi})` : 'Unavailable'}
          </p>
        </div>
      </div>

      {viewMode === 'chart' ? (
        <div className="mt-5">
          {/* Interactive status readout */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50/70 px-3.5 py-2 text-xs text-gray-700">
            {activeHour ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-semibold text-gray-900">{activeHour.label}</span>
                <span className="tabular-nums">
                  AQI: <strong>{activeHour.aqi ?? '—'}</strong> ({activeHour.category})
                </span>
                <span className="tabular-nums">
                  PM2.5: <strong>{activeHour.pollutants.pm25 ?? '—'}</strong> µg/m³
                </span>
                <span className="tabular-nums">Temp: {Math.round(activeHour.tempC)}°C</span>
              </div>
            ) : (
              <span>Hover or focus any hour bar to inspect AQI and PM2.5 details.</span>
            )}
          </div>

          <div className="overflow-x-auto pb-2">
            <div
              className="flex min-w-[540px] items-end gap-1.5 border-b border-gray-200 pt-4 pb-2"
              style={{ height: '185px' }}
              role="list"
              aria-label="Hourly AQI bar chart"
            >
              {displayHours.map((h, idx) => {
                const visuals = getAqiVisuals(h.tier, h.category);
                const val = h.aqi ?? 0;
                const heightPct = h.aqi !== null ? Math.max(10, Math.round((val / maxAqi) * 100)) : 8;
                const isSelected = activeIndex === idx;

                return (
                  <button
                    key={h.time}
                    type="button"
                    role="listitem"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`${h.label}: AQI ${h.aqi ?? 'unavailable'}, ${h.category}`}
                    className={`group flex flex-1 flex-col items-center justify-end h-full rounded-md px-0.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-gray-50'
                    }`}
                  >
                    <span className="mb-1 text-[11px] font-medium text-gray-700 tabular-nums">
                      {h.aqi ?? '—'}
                    </span>
                    <div
                      className="w-full max-w-[26px] rounded-t-md transition-all duration-200"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: visuals.barColor,
                        opacity: isSelected ? 1 : 0.9,
                      }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="flex min-w-[540px] gap-1.5 pt-2">
              {displayHours.map((h, idx) => (
                <div
                  key={`${h.time}-lbl`}
                  className="flex-1 text-center text-[11px] font-medium text-gray-600 tabular-nums whitespace-nowrap"
                >
                  {idx % 2 === 0 || displayHours.length <= 12 ? h.label : ''}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2 pr-3 font-medium">Time</th>
                <th className="py-2 px-3 font-medium">AQI</th>
                <th className="py-2 px-3 font-medium">Status</th>
                <th className="py-2 px-3 font-medium">PM2.5</th>
                <th className="py-2 pl-3 font-medium">Condition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayHours.map((h) => {
                const visuals = getAqiVisuals(h.tier, h.category);
                return (
                  <tr key={h.time}>
                    <td className="py-2 pr-3 font-medium text-gray-900">{h.label}</td>
                    <td className="py-2 px-3 font-semibold text-gray-900 tabular-nums">{h.aqi ?? '—'}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${visuals.badgeBg} ${visuals.badgeText} ${visuals.badgeBorder}`}
                      >
                        {visuals.label}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-gray-700 tabular-nums">
                      {h.pollutants.pm25 !== null ? `${h.pollutants.pm25} µg/m³` : '—'}
                    </td>
                    <td className="py-2 pl-3 text-gray-600">{h.condition}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
