import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff, ArrowRight, MapPin } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { ApiClientError } from '../services/api';
import { MapLocationPickerModal } from '../components/MapLocationPickerModal';
import type { LocationSelection } from '../types';

export function Register() {
  const { user, authLoading, register } = useAirAware();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [locationText, setLocationText] = useState('');
  const [pickedLocation, setPickedLocation] = useState<LocationSelection | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authLoading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    const trimmedLoc = locationText.trim();
    if (!pickedLocation && trimmedLoc.length < 2) {
      setError('Please enter your location or select a spot on the map.');
      return;
    }

    const resolvedLocation: LocationSelection = pickedLocation
      ? pickedLocation
      : { label: trimmedLoc, q: trimmedLoc };

    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        location: resolvedLocation,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to create your account right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-white">
      {/* Photorealistic green meadow background fading cleanly to white at top */}
      <div className="pointer-events-none absolute inset-0">
        <img
          src="/elair-login-farmland.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-x-[-1] object-cover object-bottom"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white via-white/55 to-white/15" />
      </div>

      <div className="relative z-10 mx-auto max-w-md px-4 py-8 sm:px-6">
        <div className="surface-card p-6 space-y-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Get Started</p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900">Create your Elair account</h1>
            <p className="mt-1.5 text-sm text-gray-600">
              Create an account to personalize your daily air-quality guidance.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-gray-700 mb-1.5">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Amrutha R"
                className="w-full rounded-full border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-gray-700 mb-1.5">
                Email address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-full border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-location" className="block text-xs font-semibold text-gray-700 mb-1.5">
                Location
              </label>
              <div className="relative">
                <input
                  id="reg-location"
                  type="text"
                  value={locationText}
                  onChange={(e) => {
                    setLocationText(e.target.value);
                    setPickedLocation(null);
                  }}
                  placeholder="Enter city or click the map pin"
                  className="w-full rounded-full border border-gray-300 bg-white py-2.5 pl-4 pr-12 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-800 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  aria-label="Pick location on map"
                  title="Pick location on map"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {pickedLocation && (
                <p className="mt-1.5 text-[11px] font-medium text-emerald-800">
                  Selected on map: {pickedLocation.label}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-gray-700 mb-1.5">
                Password <span className="font-normal text-gray-500">(min. 8 characters)</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-full border border-gray-300 bg-white py-2.5 pl-4 pr-11 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-800 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-emerald-800 bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-900 hover:border-emerald-900 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="border-t border-gray-100 pt-4 text-center text-xs text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-emerald-800 hover:text-emerald-900">
              Sign in
            </Link>
          </div>
        </div>
      </div>

      <MapLocationPickerModal
        isOpen={mapOpen}
        initialLocation={pickedLocation}
        onClose={() => setMapOpen(false)}
        onConfirm={(loc) => {
          setPickedLocation(loc);
          setLocationText(loc.label);
        }}
      />
    </div>
  );
}
