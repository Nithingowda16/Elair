import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2, ArrowRight } from 'lucide-react';
import { LocationSelector } from '../components/LocationSelector';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAirAware } from '../context/AirAwareContext';
import { formatTemp, getAqiVisuals } from '../utils/aqi';
import type {
  AgeGroup,
  DailyActivity,
  ExposureLevel,
  TimePeriod,
  TransportMode,
  UserProfile,
} from '../types';

const AGE_GROUPS: AgeGroup[] = ['Child', 'Adult', 'Senior'];
const ACTIVITIES: DailyActivity[] = [
  'College',
  'Office',
  'Walking',
  'Running',
  'Cycling',
  'Outdoor sports',
  'Shopping',
  'Other',
];
const TRANSPORT_MODES: TransportMode[] = [
  'Walking',
  'Bicycle',
  'Motorcycle',
  'Car',
  'Bus',
  'Metro',
  'Cab',
  'Carpool',
];
const EXPOSURE_LEVELS: ExposureLevel[] = ['Low', 'Medium', 'High'];
const TIME_PERIODS: TimePeriod[] = [
  'Early Morning (5–8 AM)',
  'Morning (8–11 AM)',
  'Midday (11 AM–3 PM)',
  'Late Afternoon (3–6 PM)',
  'Evening (6–9 PM)',
  'Night (9 PM+)',
];

export function Setup() {
  const navigate = useNavigate();
  const {
    location,
    profile,
    envData,
    weatherLoading,
    weatherError,
    tempUnit,
    updateProfile,
    refreshWeather,
    generatePlan,
    planLoading,
  } = useAirAware();

  const [draftProfile, setDraftProfile] = useState<UserProfile>(profile);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleActivity = (act: DailyActivity) => {
    setDraftProfile((prev) => {
      const exists = prev.activities.includes(act);
      if (exists && prev.activities.length === 1) return prev;
      return {
        ...prev,
        activities: exists ? prev.activities.filter((a) => a !== act) : [...prev.activities, act],
      };
    });
  };

  const toggleTimePeriod = (period: TimePeriod) => {
    setDraftProfile((prev) => {
      const exists = prev.preferredTimes.includes(period);
      if (exists && prev.preferredTimes.length === 1) return prev;
      return {
        ...prev,
        preferredTimes: exists
          ? prev.preferredTimes.filter((t) => t !== period)
          : [...prev.preferredTimes, period],
      };
    });
  };

  const handleAnalyzeDay = async (targetPath: '/dashboard' | '/daily-plan') => {
    setFormError(null);
    if (!location) {
      setFormError('Please select a location above before generating your personalized analysis.');
      return;
    }
    await updateProfile(draftProfile);
    await generatePlan({ locationOverride: location, profileOverride: draftProfile });
    navigate(targetPath);
  };

  const aqiVisuals = envData ? getAqiVisuals(envData.current.tier, envData.current.category) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Where are you today?</h1>
        <p className="mt-2 text-sm text-gray-600">
          Select your location and daily routine so Elair can pair local conditions with practical guidance.
        </p>
      </div>

      {/* Location Selection */}
      <section aria-labelledby="location-setup-heading" className="surface-card p-6 space-y-6">
        <h2 id="location-setup-heading" className="text-lg font-semibold text-gray-900">
          1. Location Setup
        </h2>

        <LocationSelector />

        {weatherLoading && (
          <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
            Fetching latest weather and air-quality conditions...
          </div>
        )}

        {weatherError && <ErrorBanner error={weatherError} onRetry={() => void refreshWeather()} />}

        {envData && !weatherLoading && aqiVisuals && (
          <div className="rounded-xl border border-gray-200 bg-blue-50/40 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
                  Selected Location
                </p>
                <p className="mt-1 text-lg font-semibold text-gray-900">{envData.location.displayName}</p>
                <p className="mt-1 text-xs text-gray-600">
                  Weather: {formatTemp(envData.current.weather.tempC, tempUnit)} ·{' '}
                  {envData.current.weather.condition} · Humidity {envData.current.weather.humidity}% · Wind{' '}
                  {envData.current.weather.windKph} km/h
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shrink-0">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-gray-500">Current AQI</p>
                  <p className="text-2xl font-bold text-gray-900 tabular-nums">
                    {envData.current.aqi ?? '—'}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${aqiVisuals.badgeBg} ${aqiVisuals.badgeText} ${aqiVisuals.badgeBorder}`}
                >
                  {aqiVisuals.label}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Profile Setup */}
      <section id="profile" aria-labelledby="profile-setup-heading" className="surface-card p-6 space-y-7">
        <div>
          <h2 id="profile-setup-heading" className="text-lg font-semibold text-gray-900">
            2. Routine &amp; Lifestyle Profile
          </h2>
          <p className="mt-1 text-xs text-gray-600">
            Saved to your account to tailor outdoor timing, commute suggestions, and indoor guidance.
          </p>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Age group</legend>
          <div className="mt-2.5 grid grid-cols-3 gap-3 max-w-md">
            {AGE_GROUPS.map((age) => {
              const selected = draftProfile.ageGroup === age;
              return (
                <button
                  key={age}
                  type="button"
                  onClick={() => setDraftProfile((p) => ({ ...p, ageGroup: age }))}
                  aria-pressed={selected}
                  className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {age}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">
            Daily activities <span className="font-normal text-gray-500">(select one or more)</span>
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {ACTIVITIES.map((act) => {
              const selected = draftProfile.activities.includes(act);
              return (
                <button
                  key={act}
                  type="button"
                  onClick={() => toggleActivity(act)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  {act}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Primary transportation</legend>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {TRANSPORT_MODES.map((mode) => {
              const selected = draftProfile.transport === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDraftProfile((p) => ({ ...p, transport: mode }))}
                  aria-pressed={selected}
                  className={`rounded-full border px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Typical daily outdoor exposure</legend>
          <div className="mt-2.5 grid grid-cols-3 gap-3 max-w-md">
            {EXPOSURE_LEVELS.map((lvl) => {
              const selected = draftProfile.outdoorExposure === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDraftProfile((p) => ({ ...p, outdoorExposure: lvl }))}
                  aria-pressed={selected}
                  className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">
            Preferred outdoor activity windows{' '}
            <span className="font-normal text-gray-500">(select one or more)</span>
          </legend>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {TIME_PERIODS.map((period) => {
              const selected = draftProfile.preferredTimes.includes(period);
              return (
                <button
                  key={period}
                  type="button"
                  onClick={() => toggleTimePeriod(period)}
                  aria-pressed={selected}
                  className={`flex items-center justify-between rounded-full border px-4 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span>{period}</span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </fieldset>

        {formError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
          <button
            type="button"
            disabled={planLoading || weatherLoading}
            onClick={() => void handleAnalyzeDay('/dashboard')}
            className="btn-primary"
          >
            {planLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Analyzing your environment...
              </>
            ) : (
              <>
                Analyze My Day
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
          <button
            type="button"
            disabled={planLoading || weatherLoading}
            onClick={() => void handleAnalyzeDay('/daily-plan')}
            className="btn-secondary"
          >
            Generate My Plan
          </button>
        </div>
      </section>
    </div>
  );
}
