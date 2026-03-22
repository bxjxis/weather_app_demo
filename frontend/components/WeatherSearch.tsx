'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { locationApi } from '@/lib/api';
import type { LocationResult } from '@/lib/types';

interface Props {
  onSubmit: (args: {
    location: LocationResult;
    startDate: string;
    endDate: string;
    temperatureUnit: 'CELSIUS' | 'FAHRENHEIT' | 'KELVIN';
  }) => void;
  loading: boolean;
  /** Called when a non-recoverable error occurs (e.g. geolocation denied). */
  onError?: (message: string) => void;
}

/** Matches "lat, lon" or "lat lon" patterns, e.g. "51.5, -0.12" */
const COORD_PATTERN = /^\s*(-?\d+\.?\d*)\s*[,\s]\s*(-?\d+\.?\d*)\s*$/;

type SearchMode = 'text' | 'coords';

export default function WeatherSearch({ onSubmit, loading, onError }: Props) {
  // --- shared state ---
  const [mode, setMode] = useState<SearchMode>('text');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [unit, setUnit] = useState<'CELSIUS' | 'FAHRENHEIT' | 'KELVIN'>('CELSIUS');

  // --- text-search state ---
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<LocationResult[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<LocationResult | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // --- coordinate-search state ---
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [coordHint, setCoordHint] = useState(''); // validation error message

  // Set default dates: today → today
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]!;
    setStartDate(today);
    setEndDate(today);
  }, []);

  // ── helpers ────────────────────────────────────────────────────────────────

  /** Build a minimal LocationResult stub from raw coordinates.
   *  id='' is the sentinel that tells page.tsx to use lat/lon for the API call. */
  function coordLocation(latitude: number, longitude: number, name?: string): LocationResult {
    return {
      id: '',
      resolvedName: name ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
      country: '',
      state: null,
      latitude,
      longitude,
    };
  }

  /** Returns an error string if coordinates are invalid, or '' if OK. */
  function validateCoords(latStr: string, lonStr: string): string {
    const la = parseFloat(latStr);
    const lo = parseFloat(lonStr);
    if (isNaN(la) || isNaN(lo)) return 'Enter valid numbers for both fields.';
    if (la < -90 || la > 90)    return 'Latitude must be between −90 and 90.';
    if (lo < -180 || lo > 180)  return 'Longitude must be between −180 and 180.';
    return '';
  }

  // ── text mode ──────────────────────────────────────────────────────────────

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);
    setSelectedLocation(null);

    // Auto-detect if the user typed coordinates (e.g. "51.5, -0.12")
    const m = COORD_PATTERN.exec(value);
    if (m) {
      setMode('coords');
      setLat(m[1]!);
      setLon(m[2]!);
      setSuggestions([]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.length < 2) { setSuggestions([]); return; }

    // Debounced autocomplete request
    debounceRef.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await locationApi.search(value, 5);
        setSuggestions(res.results);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      } finally {
        setSearchLoading(false);
      }
    }, 350);
  }, []);

  const selectLocation = (loc: LocationResult) => {
    setSelectedLocation(loc);
    setQuery(`${loc.resolvedName}${loc.country ? ', ' + loc.country : ''}`);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── geolocation ────────────────────────────────────────────────────────────

  /** Uses the browser Geolocation API, then auto-submits with today's dates. */
  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        const { latitude, longitude } = pos.coords;
        // Switch to coords mode and populate fields
        setMode('coords');
        setLat(String(latitude));
        setLon(String(longitude));
        // Auto-submit with whatever dates are currently set
        const today = new Date().toISOString().split('T')[0]!;
        onSubmit({
          location: coordLocation(latitude, longitude, 'My Location'),
          startDate: startDate || today,
          endDate: endDate || today,
          temperatureUnit: unit,
        });
      },
      (err) => {
        setGeoLoading(false);
        const msg =
          err.code === 1
            ? 'Location access denied. Allow browser location permission and try again.'
            : 'Could not retrieve your location. Please try again.';
        onError ? onError(msg) : alert(msg);
      },
      { timeout: 10_000 },
    );
  };

  // ── form submit ────────────────────────────────────────────────────────────

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) return;

    if (mode === 'coords') {
      const err = validateCoords(lat, lon);
      if (err) { setCoordHint(err); return; }
      setCoordHint('');
      onSubmit({
        location: coordLocation(parseFloat(lat), parseFloat(lon)),
        startDate,
        endDate,
        temperatureUnit: unit,
      });
    } else {
      if (!selectedLocation) return;
      onSubmit({ location: selectedLocation, startDate, endDate, temperatureUnit: unit });
    }
  };

  const switchMode = (next: SearchMode) => {
    setMode(next);
    setCoordHint('');
    if (next === 'text') {
      setLat(''); setLon('');
    } else {
      setSelectedLocation(null);
      setSuggestions([]);
    }
  };

  // Date bounds
  const maxDate = new Date(Date.now() + 16 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]!;
  const canSubmit = mode === 'coords' ? lat !== '' && lon !== '' : !!selectedLocation;

  return (
    <form onSubmit={handleSubmit} className="card">
      {/* Title + mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <span>🌤</span> Search Weather
        </h2>

        {/* City/ZIP ↔ Coordinates toggle */}
        <div className="flex rounded-xl overflow-hidden border border-slate-600/60 text-xs font-medium">
          <button
            type="button"
            onClick={() => switchMode('text')}
            className={`px-3 py-1.5 transition-colors ${
              mode === 'text'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            🔍 City / ZIP
          </button>
          <button
            type="button"
            onClick={() => switchMode('coords')}
            className={`px-3 py-1.5 transition-colors ${
              mode === 'coords'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            📍 Coordinates
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        {/* ── Location input (switches by mode) ── */}
        {mode === 'text' ? (
          /* Text autocomplete with geolocation button */
          <div className="sm:col-span-2 relative" ref={wrapperRef}>
            <label className="label">Location</label>
            <div className="relative">
              <input
                className="input pr-20"
                type="text"
                placeholder="City, ZIP code, or landmark…"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                required
              />

              {/* Autocomplete loading spinner */}
              {searchLoading && (
                <span className="absolute right-12 top-1/2 -translate-y-1/2 text-slate-400 text-sm animate-spin">
                  ↻
                </span>
              )}

              {/* Geolocation button embedded in input */}
              <button
                type="button"
                onClick={handleGeolocate}
                disabled={geoLoading || loading}
                title="Use my current location"
                className="absolute right-2 top-1/2 -translate-y-1/2
                           text-slate-400 hover:text-sky-400 transition-colors
                           disabled:opacity-40 text-lg leading-none px-1"
              >
                {geoLoading
                  ? <span className="text-sm animate-spin inline-block">↻</span>
                  : '📍'}
              </button>
            </div>

            {/* Autocomplete dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute z-50 w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => selectLocation(s)}
                      className="w-full text-left px-4 py-3 hover:bg-slate-700 transition-colors"
                    >
                      <span className="font-medium text-white">{s.resolvedName}</span>
                      <span className="text-slate-400 text-sm ml-2">
                        {s.state ? `${s.state}, ` : ''}{s.country}
                      </span>
                      {s.suggestion && (
                        <span className="block text-xs text-sky-400 mt-0.5">{s.suggestion}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          /* Coordinate number inputs */
          <div className="sm:col-span-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Latitude</label>
                <input
                  className="input"
                  type="number"
                  placeholder="−90 to 90"
                  min={-90}
                  max={90}
                  step="any"
                  value={lat}
                  onChange={(e) => { setLat(e.target.value); setCoordHint(''); }}
                  required
                />
              </div>
              <div>
                <label className="label">Longitude</label>
                <input
                  className="input"
                  type="number"
                  placeholder="−180 to 180"
                  min={-180}
                  max={180}
                  step="any"
                  value={lon}
                  onChange={(e) => { setLon(e.target.value); setCoordHint(''); }}
                  required
                />
              </div>
            </div>
            {/* Inline validation message */}
            {coordHint && (
              <p className="text-xs text-red-400 mt-1.5">{coordHint}</p>
            )}
          </div>
        )}

        {/* Start date */}
        <div>
          <label className="label">Start Date</label>
          <input
            className="input"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            min="1979-01-01"
            max={maxDate}
            required
          />
        </div>

        {/* End date */}
        <div>
          <label className="label">End Date</label>
          <input
            className="input"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            min={startDate || '1979-01-01'}
            max={maxDate}
            required
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        {/* Temperature unit selector */}
        <div>
          <label className="label">Unit</label>
          <select
            className="input w-auto"
            value={unit}
            onChange={(e) => setUnit(e.target.value as typeof unit)}
          >
            <option value="CELSIUS">°C — Celsius</option>
            <option value="FAHRENHEIT">°F — Fahrenheit</option>
            <option value="KELVIN">K — Kelvin</option>
          </select>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading || !canSubmit}
          className="btn-primary ml-auto flex items-center gap-2"
        >
          {loading ? (
            <>
              <span className="animate-spin">↻</span> Fetching…
            </>
          ) : (
            <>
              <span>🔍</span> Get Weather
            </>
          )}
        </button>
      </div>
    </form>
  );
}
