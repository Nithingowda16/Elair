import { useAirAware } from '../context/AirAwareContext';
import { getAqiVisuals } from '../utils/aqi';
import { CheckCircle2, AlertTriangle, ShieldAlert, Info } from 'lucide-react';

function StatusIcon({ tier }: { tier: string }) {
  if (tier === 'good') return <CheckCircle2 className="h-4 w-4 text-green-700" aria-hidden="true" />;
  if (tier === 'moderate') return <Info className="h-4 w-4 text-amber-700" aria-hidden="true" />;
  if (tier === 'poor') return <AlertTriangle className="h-4 w-4 text-orange-700" aria-hidden="true" />;
  return <ShieldAlert className="h-4 w-4 text-red-700" aria-hidden="true" />;
}

export function AQICard() {
  const { envData } = useAirAware();
  if (!envData) return null;

  const { current, meta, location } = envData;
  const visuals = getAqiVisuals(current.tier, current.category);
  const aqiPct = current.aqi !== null ? Math.min(100, Math.max(4, Math.round((current.aqi / 300) * 100))) : 0;

  return (
    <section aria-labelledby="aqi-heading" className="surface-card p-6">
      <div>
        <p id="aqi-heading" className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          Air Quality
        </p>
        <p className="mt-0.5 text-sm font-medium text-gray-700">{location.displayName}</p>
      </div>

      <div className="mt-5 flex items-baseline gap-4">
        <span className="text-5xl font-bold tracking-tight text-gray-900 tabular-nums">
          {current.aqi !== null ? current.aqi : '—'}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${visuals.badgeBg} ${visuals.badgeText} ${visuals.badgeBorder}`}
        >
          <StatusIcon tier={current.tier} />
          {visuals.label}
        </span>
      </div>

      <div className="mt-4" aria-label={`AQI level ${visuals.levelNumber} of 5: ${visuals.label}`}>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${aqiPct}%`, backgroundColor: visuals.barColor }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-gray-500">
          <span>0 Good</span>
          <span>100 Moderate</span>
          <span>150 Poor</span>
          <span>200+ Unhealthy</span>
        </div>
      </div>

      <p className="mt-4 text-sm text-gray-700 leading-relaxed">{current.guidance}</p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3.5 text-xs text-gray-500">
        <span>
          Primary driver:{' '}
          <strong className="font-medium text-gray-800">{current.dominantPollutant || 'N/A'}</strong>
        </span>
        <span>Last updated: {meta.lastUpdated}</span>
      </div>
    </section>
  );
}
