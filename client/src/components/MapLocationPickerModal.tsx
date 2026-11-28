import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, Search, LocateFixed, Loader2, MapPin, Check } from 'lucide-react';
import type { EnvironmentalData, LocationSelection } from '../types';

/** Enriches the saved location selection with resolved environmental coordinates when available. */
export function buildInitialMapLocation(
  location: LocationSelection | null,
  envData: EnvironmentalData | null
): LocationSelection | null {
  if (location) {
    return {
      ...location,
      lat: location.lat ?? envData?.location?.lat,
      lon: location.lon ?? envData?.location?.lon,
      label: envData?.location?.name || location.label,
    };
  }
  if (envData?.location) {
    return {
      label: envData.location.displayName || envData.location.name,
      q: `${envData.location.lat},${envData.location.lon}`,
      lat: envData.location.lat,
      lon: envData.location.lon,
    };
  }
  return null;
}

const CUSTOM_PIN_ICON = L.divIcon({
  className: '',
  html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;transform:translate(-50%,-100%);">
    <svg width="28" height="34" viewBox="0 0 28 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 20 14 20s14-9.5 14-20C28 6.268 21.732 0 14 0z" fill="#065F46"/>
      <circle cx="14" cy="13.5" r="5" fill="#FFFFFF"/>
    </svg>
  </div>`,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) throw new Error('Reverse geocode failed');
    const data = await res.json();
    const addr = data?.address || {};
    const parts = [
      addr.suburb || addr.neighbourhood || addr.town || addr.village || addr.city || addr.county,
      addr.city && addr.city !== addr.town ? addr.city : addr.state,
      addr.country,
    ].filter(Boolean);
    const unique = parts.filter((v: string, i: number, a: string[]) => a.indexOf(v) === i);
    if (unique.length > 0) return unique.join(', ');
    if (data?.display_name) return String(data.display_name).split(',').slice(0, 3).join(',').trim();
  } catch {
    // Fall back to coordinates label
  }
  return `Selected Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
}

export function MapLocationPickerModal({
  isOpen,
  initialLocation,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  initialLocation?: LocationSelection | null;
  onClose: () => void;
  onConfirm: (loc: LocationSelection) => void;
}) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [picked, setPicked] = useState<LocationSelection | null>(initialLocation || null);
  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPicked(initialLocation || null);
    setStatusError(null);
  }, [isOpen, initialLocation]);

  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    const startLat = initialLocation?.lat ?? 20.5937;
    const startLon = initialLocation?.lon ?? 78.9629;
    const startZoom = initialLocation?.lat !== undefined ? 11 : 3;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLon],
      zoom: startZoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (initialLocation?.lat !== undefined && initialLocation?.lon !== undefined) {
      markerRef.current = L.marker([initialLocation.lat, initialLocation.lon], {
        icon: CUSTOM_PIN_ICON,
      }).addTo(map);
    }

    const handleSelectPoint = async (lat: number, lon: number) => {
      const rLat = Number(lat.toFixed(4));
      const rLon = Number(lon.toFixed(4));
      if (markerRef.current) {
        markerRef.current.setLatLng([rLat, rLon]);
      } else {
        markerRef.current = L.marker([rLat, rLon], { icon: CUSTOM_PIN_ICON }).addTo(map);
      }
      setResolving(true);
      setStatusError(null);
      const label = await reverseGeocode(rLat, rLon);
      setPicked({
        label,
        q: `${rLat},${rLon}`,
        lat: rLat,
        lon: rLon,
      });
      setResolving(false);
    };

    map.on('click', (e: L.LeafletMouseEvent) => {
      void handleSelectPoint(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [isOpen, initialLocation?.lat, initialLocation?.lon]);

  if (!isOpen) return null;

  const focusMapOn = (lat: number, lon: number, label: string) => {
    const rLat = Number(lat.toFixed(4));
    const rLon = Number(lon.toFixed(4));
    if (mapRef.current) {
      mapRef.current.setView([rLat, rLon], 12, { animate: true });
      if (markerRef.current) {
        markerRef.current.setLatLng([rLat, rLon]);
      } else {
        markerRef.current = L.marker([rLat, rLon], { icon: CUSTOM_PIN_ICON }).addTo(mapRef.current);
      }
    }
    setPicked({
      label,
      q: `${rLat},${rLon}`,
      lat: rLat,
      lon: rLon,
    });
  };

  const handleSearchOnMap = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (q.length < 2) return;
    setSearching(true);
    setStatusError(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!res.ok) throw new Error('Search failed');
      const items = await res.json();
      if (!Array.isArray(items) || items.length === 0) {
        setStatusError('No matching place found on the map. Try clicking directly on the map instead.');
        return;
      }
      const first = items[0];
      const lat = Number.parseFloat(first.lat);
      const lon = Number.parseFloat(first.lon);
      const label = String(first.display_name || q).split(',').slice(0, 3).join(',').trim();
      focusMapOn(lat, lon, label);
    } catch {
      setStatusError('Unable to search map right now. You can click anywhere directly on the map.');
    } finally {
      setSearching(false);
    }
  };

  const handleDetectGps = () => {
    setStatusError(null);
    if (!navigator.geolocation) {
      setStatusError('Geolocation is unavailable in this browser. Click anywhere on the map instead.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const label = await reverseGeocode(lat, lon);
        focusMapOn(lat, lon, label);
        setGeoLoading(false);
      },
      () => {
        setGeoLoading(false);
        setStatusError('Could not access device location. Click anywhere on the map to place a pin.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 id="map-picker-title" className="text-base font-semibold text-gray-900">
              Select Location on Map
            </h2>
            <p className="text-xs text-gray-500">
              Click anywhere on the map, search a place, or use GPS to set your location.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map picker"
            className="rounded-full border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & GPS Bar */}
        <div className="flex flex-col gap-2.5 border-b border-gray-100 bg-gray-50/50 px-5 py-3 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchOnMap} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Jump map to city, neighborhood, or landmark..."
                className="w-full rounded-full border border-gray-300 bg-white py-2 pl-9 pr-4 text-xs text-gray-900 placeholder:text-gray-400 focus:border-emerald-800 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-800 hover:bg-gray-100 cursor-pointer"
            >
              {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Find'}
            </button>
          </form>

          <button
            type="button"
            onClick={handleDetectGps}
            disabled={geoLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-800 hover:bg-gray-100 cursor-pointer shrink-0"
          >
            {geoLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-800" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-emerald-800" />
            )}
            Use GPS
          </button>
        </div>

        {statusError && (
          <p role="alert" className="bg-orange-50 px-5 py-2 text-xs text-orange-900 border-b border-orange-100">
            {statusError}
          </p>
        )}

        {/* Map Canvas */}
        <div ref={mapContainerRef} className="h-[340px] w-full bg-gray-100" />

        {/* Selected Location Footer */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-gray-700 min-w-0">
            <MapPin className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
            {resolving ? (
              <span className="text-gray-500">Resolving place name...</span>
            ) : picked ? (
              <span className="truncate font-medium text-gray-900">{picked.label}</span>
            ) : (
              <span className="text-gray-500">Click anywhere on the map to drop a pin.</span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!picked || resolving}
              onClick={() => {
                if (picked) {
                  onConfirm(picked);
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-800 bg-emerald-800 px-5 py-2 text-xs font-medium text-white hover:bg-emerald-900 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Use This Location
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
