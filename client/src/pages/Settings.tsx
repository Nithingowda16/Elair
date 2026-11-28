import { useState } from 'react';
import { Trash2, Shield, CheckCircle2 } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';

export function Settings() {
  const { tempUnit, setTempUnit, clearAllData, location } = useAirAware();
  const [cleared, setCleared] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleClear = async () => {
    setClearing(true);
    try {
      await clearAllData();
      setCleared(true);
      setTimeout(() => setCleared(false), 3500);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Settings &amp; Privacy</h1>
        <p className="mt-2 text-sm text-gray-600">
          Manage your display preferences, saved account history, and review how environmental data and AI are handled.
        </p>
      </div>

      {/* Display preferences */}
      <section aria-labelledby="display-prefs-heading" className="surface-card p-6 space-y-4">
        <h2 id="display-prefs-heading" className="text-base font-semibold text-gray-900">
          Display Preferences
        </h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">Temperature Unit</p>
            <p className="text-xs text-gray-600">
              Applied across Dashboard and 3-Day Forecast cards.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-gray-200 p-1 bg-white self-start">
            {(['C', 'F'] as const).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => setTempUnit(unit)}
                aria-pressed={tempUnit === unit}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tempUnit === unit ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                °{unit}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Account & Data Privacy */}
      <section aria-labelledby="privacy-heading" className="surface-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <h2 id="privacy-heading" className="text-base font-semibold text-gray-900">
            Account &amp; Data Privacy
          </h2>
        </div>

        <div className="space-y-2 text-xs text-gray-600 leading-relaxed">
          <p className="font-semibold text-gray-900">What data is used?</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Environmental data:</strong> Only your selected city name or approximate coordinates are used to retrieve local conditions, hourly AQI, and alerts.
            </li>
            <li>
              <strong>Personalized guidance:</strong> Your general lifestyle preferences (age group, activity types, commute mode, exposure level) and local environmental metrics are used to generate recommendations.
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <div className="text-xs text-gray-500">
            Active saved location: <strong className="text-gray-800">{location ? location.label : 'None'}</strong>
          </div>
          <button
            type="button"
            disabled={clearing}
            onClick={() => void handleClear()}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {clearing ? 'Clearing...' : 'Clear My Saved Data'}
          </button>
        </div>

        {cleared && (
          <p role="status" className="flex items-center gap-1.5 text-xs font-medium text-green-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Your saved environmental snapshots, daily plans, assistant history, and profile preferences in Neon DB have been cleared.
          </p>
        )}
      </section>

      <section aria-labelledby="disclaimer-heading" className="rounded-xl border border-gray-200 bg-blue-50/50 p-6">
        <h2 id="disclaimer-heading" className="text-sm font-semibold text-gray-900">
          Environmental Guidance &amp; Safety Notice
        </h2>
        <p className="mt-2 text-xs text-gray-700 leading-relaxed">
          Elair provides general environmental decision support based on WeatherAPI measurements and
          AI-generated reasoning from Google Gemini. It does not provide medical advice, diagnosis, or
          guaranteed protection from air pollutants. Exposure comparisons on the Impact Simulator are
          application estimates based on relative activity and environmental factors, not clinical measurements.
          If you have respiratory or cardiovascular conditions, consult a qualified healthcare professional.
        </p>
      </section>
    </div>
  );
}
