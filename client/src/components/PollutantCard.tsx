import type { Pollutants } from '../types';

interface PollutantMetric {
  key: keyof Pollutants;
  label: string;
  unit: string;
  value: number | null;
  note: string;
}

export function PollutantCard({ pollutants }: { pollutants: Pollutants }) {
  const items: PollutantMetric[] = [
    { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', value: pollutants.pm25, note: 'Fine particles' },
    { key: 'pm10', label: 'PM10', unit: 'µg/m³', value: pollutants.pm10, note: 'Coarse dust' },
    { key: 'no2', label: 'NO₂', unit: 'µg/m³', value: pollutants.no2, note: 'Traffic gas' },
    { key: 'o3', label: 'O₃', unit: 'µg/m³', value: pollutants.o3, note: 'Ground ozone' },
    { key: 'so2', label: 'SO₂', unit: 'µg/m³', value: pollutants.so2, note: 'Sulfur dioxide' },
    { key: 'co', label: 'CO', unit: 'µg/m³', value: pollutants.co, note: 'Carbon monoxide' },
  ];

  return (
    <section aria-labelledby="pollutants-heading" className="surface-card p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 id="pollutants-heading" className="text-sm font-semibold text-gray-900">
          Current Pollutants
        </h2>
        <span className="text-xs text-gray-500">Latest available readings</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.key}
            className="rounded-lg border border-gray-200 bg-white px-3.5 py-3"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold text-gray-700">{item.label}</span>
              <span className="text-[11px] text-gray-400">{item.unit}</span>
            </div>
            <p className="mt-1.5 text-xl font-semibold text-gray-900 tabular-nums">
              {item.value !== null ? item.value : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-gray-500">{item.note}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
