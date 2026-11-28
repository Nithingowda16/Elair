import { useEffect, useState } from 'react';
import { LocateFixed, Search, Loader2, MapPin, Check, Map as MapIcon } from 'lucide-react';
import { searchLocationsApi } from '../services/api';
import type { LocationSelection, SearchLocationItem } from '../types';
import { useAirAware } from '../context/AirAwareContext';
import { MapLocationPickerModal } from './MapLocationPickerModal';

const POPULAR_CITIES: { label: string; q: string }[] = [
  { label: 'Bengaluru, India', q: 'Bengaluru' },
  { label: 'New Delhi, India', q: 'New Delhi' },
  { label: 'London, UK', q: 'London' },
  { label: 'San Francisco, US', q: 'San Francisco' },
  { label: 'Singapore', q: 'Singapore' },
];

export function LocationSelector({
  onSelected,
}: {
  onSelected?: (loc: LocationSelection) => void;
}) {
  const { location, selectLocation, weatherLoading } = useAirAware();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchLocationItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await searchLocationsApi(trimmed);
        setResults(res.results);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Unable to search locations.');
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  const handleChoose = async (loc: LocationSelection) => {
    setGeoError(null);
    setSearchError(null);
    const data = await selectLocation(loc);
    if (data && onSelected) {
      onSelected(loc);
    }
  };

  const handleUseCurrentLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable on this device. Please search or pick on the map below.');
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setGeoLoading(false);
        const { latitude, longitude } = pos.coords;
        await handleChoose({
          label: 'Current Location',
          lat: Number(latitude.toFixed(4)),
          lon: Number(longitude.toFixed(4)),
        });
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Location permission was denied. You can search or pick a spot on the map below.');
        } else if (err.code === err.TIMEOUT) {
          setGeoError('Location detection timed out. Please search or pick a spot on the map below.');
        } else {
          setGeoError('Could not determine your current location. Please search or pick on the map below.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-gray-200 p-4">
        <div>
          <p className="text-sm font-semibold text-gray-900">Option 1 · Use current location or map pin</p>
          <p className="mt-0.5 text-xs text-gray-600">
            Detect coordinates automatically or drop a pin anywhere on the interactive map.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMapOpen(true)}
            disabled={weatherLoading}
            className="btn-secondary text-xs py-2 px-4"
          >
            <MapIcon className="h-4 w-4 text-blue-600" aria-hidden="true" />
            Pick on Map
          </button>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={geoLoading || weatherLoading}
            className="btn-primary text-xs py-2 px-4"
          >
            {geoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-4 w-4" aria-hidden="true" />
            )}
            {geoLoading ? 'Detecting...' : 'Use Current Location'}
          </button>
        </div>
      </div>

      {geoError && (
        <p role="alert" className="rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-900">
          {geoError}
        </p>
      )}

      <div className="space-y-3">
        <label htmlFor="city-search-input" className="block text-sm font-semibold text-gray-900">
          Option 2 · Search for a city or area
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <input
            id="city-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type city name (e.g., Bengaluru, London, Chicago)..."
            className="w-full rounded-full border border-gray-300 bg-white py-2.5 pl-10 pr-12 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:outline-none"
          />
          {searching ? (
            <Loader2
              className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-blue-600"
              aria-hidden="true"
            />
          ) : (
            <button
              type="button"
              onClick={() => setMapOpen(true)}
              aria-label="Pick location on map"
              title="Pick location on map"
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {searchError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
            {searchError}
          </p>
        )}

        {results.length > 0 && (
          <ul
            role="listbox"
            aria-label="Matching locations"
            className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white"
          >
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setResults([]);
                    setQuery(item.displayName);
                    void handleChoose({
                      label: item.displayName,
                      q: `${item.lat},${item.lon}`,
                      lat: item.lat,
                      lon: item.lon,
                    });
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-blue-50/60 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-gray-900">
                    <MapPin className="h-4 w-4 text-gray-400 shrink-0" aria-hidden="true" />
                    {item.displayName}
                  </span>
                  <span className="text-xs font-medium text-blue-600">Select</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-1">
          <p className="text-xs text-gray-500 mb-2">Or select a city directly:</p>
          <div className="flex flex-wrap gap-2">
            {POPULAR_CITIES.map((city) => {
              const isSelected = location?.q === city.q || location?.label === city.label;
              return (
                <button
                  key={city.q}
                  type="button"
                  disabled={weatherLoading}
                  onClick={() => handleChoose({ label: city.label, q: city.q })}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  {city.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <MapLocationPickerModal
        isOpen={mapOpen}
        initialLocation={location}
        onClose={() => setMapOpen(false)}
        onConfirm={(loc) => {
          setQuery(loc.label);
          void handleChoose(loc);
        }}
      />
    </div>
  );
}
