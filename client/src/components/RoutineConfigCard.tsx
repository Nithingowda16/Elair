import type { RoutineConfig, TransportMode } from '../types';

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

interface RoutineConfigCardProps {
  idPrefix: string;
  title: string;
  badgeText: string;
  variant: 'baseline' | 'recommended';
  routine: RoutineConfig;
  onChange: (updater: (prev: RoutineConfig) => RoutineConfig) => void;
}

/** Interactive configuration card for comparing baseline and lower-exposure daily routines. */
export function RoutineConfigCard({
  idPrefix,
  title,
  badgeText,
  variant,
  routine,
  onChange,
}: RoutineConfigCardProps) {
  const isRecommended = variant === 'recommended';
  const headingId = `${idPrefix}-routine-heading`;

  return (
    <section
      aria-labelledby={headingId}
      className={
        isRecommended
          ? 'surface-card border-blue-200 bg-blue-50/20 p-6 space-y-4'
          : 'surface-card p-6 space-y-4'
      }
    >
      <div
        className={`flex items-center justify-between border-b pb-3 ${
          isRecommended ? 'border-blue-100' : 'border-gray-100'
        }`}
      >
        <h2 id={headingId} className="text-base font-semibold text-gray-900">
          {title}
        </h2>
        <span
          className={
            isRecommended
              ? 'rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700'
              : 'rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-800'
          }
        >
          {badgeText}
        </span>
      </div>

      <div className="space-y-4 text-sm">
        <div>
          <label htmlFor={`${idPrefix}-transport`} className="block text-xs font-medium text-gray-700 mb-1">
            Commute Mode
          </label>
          <select
            id={`${idPrefix}-transport`}
            value={routine.transport}
            onChange={(e) => onChange((r) => ({ ...r, transport: e.target.value as TransportMode }))}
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
            {(['Outdoors', 'Indoors'] as const).map((setting) => {
              const active = routine.exerciseLocation === setting;
              const activeClasses = isRecommended
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-gray-900 bg-gray-900 text-white';
              return (
                <button
                  key={setting}
                  type="button"
                  onClick={() => onChange((r) => ({ ...r, exerciseLocation: setting }))}
                  className={`rounded-full border px-3 py-2 text-xs font-medium cursor-pointer ${
                    active ? activeClasses : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {setting}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor={`${idPrefix}-minutes`} className="font-medium text-gray-700">
              Daily Outdoor Time
            </label>
            <span
              className={`font-semibold tabular-nums ${
                isRecommended ? 'text-blue-700' : 'text-gray-900'
              }`}
            >
              {routine.outdoorMinutes} min
            </span>
          </div>
          <input
            id={`${idPrefix}-minutes`}
            type="range"
            min={15}
            max={240}
            step={15}
            value={routine.outdoorMinutes}
            onChange={(e) => onChange((r) => ({ ...r, outdoorMinutes: Number(e.target.value) }))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-vent`} className="block text-xs font-medium text-gray-700 mb-1">
            Home Ventilation Habit
          </label>
          <select
            id={`${idPrefix}-vent`}
            value={routine.windowVentilation}
            onChange={(e) =>
              onChange((r) => ({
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
  );
}
