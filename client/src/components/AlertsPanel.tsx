import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import type { WeatherAlertItem } from '../types';

export function AlertsPanel({ alerts }: { alerts: WeatherAlertItem[] }) {
  const [expanded, setExpanded] = useState(false);

  if (!alerts || alerts.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs text-gray-600">
        <ShieldCheck className="h-4 w-4 text-green-700 shrink-0" aria-hidden="true" />
        <span>No active alerts reported for this location.</span>
      </div>
    );
  }

  const first = alerts[0];

  return (
    <section
      aria-label="Weather and environmental alerts"
      className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 text-sm text-gray-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-orange-700 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold text-gray-900">
              Weather / Environmental Alert ({alerts.length})
            </p>
            <p className="mt-0.5 text-sm text-gray-800">{first.headline || first.event}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 self-start rounded-full border border-orange-300 bg-white px-3.5 py-1.5 text-xs font-medium text-orange-900 hover:bg-orange-50 cursor-pointer"
        >
          {expanded ? 'Hide details' : 'View details'}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-3 border-t border-orange-200 pt-3 text-xs text-gray-800">
          {alerts.map((alert, idx) => (
            <div key={idx} className="rounded-lg bg-white p-3 border border-orange-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-gray-900">{alert.event}</span>
                <span className="rounded-full bg-orange-100 px-2 py-0.5 font-medium text-orange-900">
                  {alert.severity}
                </span>
              </div>
              {alert.areas && <p className="mt-1 text-gray-600">Areas: {alert.areas}</p>}
              {alert.description && <p className="mt-1.5 leading-relaxed">{alert.description}</p>}
              {alert.instruction && (
                <p className="mt-1.5 font-medium text-gray-900">Guidance: {alert.instruction}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
