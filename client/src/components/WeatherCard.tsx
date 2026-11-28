import { Cloud, Droplets, Wind, Sun, Umbrella } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { formatTemp } from '../utils/aqi';
import type { WeatherCurrent } from '../types';

export function WeatherCard({ weather }: { weather: WeatherCurrent }) {
  const { tempUnit } = useAirAware();

  const metrics = [
    { label: 'Feels like', value: formatTemp(weather.feelsLikeC, tempUnit), icon: Cloud },
    { label: 'Humidity', value: `${weather.humidity}%`, icon: Droplets },
    { label: 'Wind', value: `${weather.windKph} km/h`, icon: Wind },
    { label: 'Precipitation', value: `${weather.precipMm} mm`, icon: Umbrella },
    { label: 'UV Index', value: String(weather.uv), icon: Sun },
  ];

  return (
    <section aria-labelledby="weather-heading" className="surface-card p-6">
      <div className="flex items-center justify-between">
        <h2 id="weather-heading" className="text-sm font-semibold text-gray-900">
          Weather Conditions
        </h2>
        <span className="text-xs text-gray-500">{weather.condition}</span>
      </div>

      <div className="mt-4 flex items-baseline gap-3">
        <span className="text-4xl font-bold tracking-tight text-gray-900 tabular-nums">
          {formatTemp(weather.tempC, tempUnit)}
        </span>
        <span className="text-sm text-gray-600">{weather.condition}</span>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="rounded-lg border border-gray-200 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-xs text-gray-500">
                <Icon className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                {m.label}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-gray-900 tabular-nums">{m.value}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
