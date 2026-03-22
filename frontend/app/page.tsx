'use client';

import { useState, useCallback } from 'react';
import { weatherApi } from '@/lib/api';
import type { LocationResult, WeatherSession } from '@/lib/types';

import PmAcceleratorBanner from '@/components/PmAcceleratorBanner';
import WeatherSearch from '@/components/WeatherSearch';
import WeatherResultsPanel from '@/components/WeatherResultsPanel';
import MapView from '@/components/MapView';
import YouTubePanel from '@/components/YouTubePanel';
import SessionHistory from '@/components/SessionHistory';
import Toast from '@/components/Toast';

export default function HomePage() {
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [activeSession, setActiveSession] = useState<WeatherSession | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  /** Show a toast error and clear it when dismissed. */
  const showError = useCallback((msg: string) => setToastMessage(msg), []);

  const handleSearch = async (args: {
    location: LocationResult;
    startDate: string;
    endDate: string;
    temperatureUnit: 'CELSIUS' | 'FAHRENHEIT' | 'KELVIN';
  }) => {
    setLoading(true);
    setToastMessage('');

    try {
      // If location.id is empty the user entered raw coordinates; use lat/lon.
      const isCoordSearch = !args.location.id;

      const result = await weatherApi.create({
        ...(isCoordSearch
          ? { lat: args.location.latitude, lon: args.location.longitude }
          : { locationId: args.location.id }),
        startDate: args.startDate,
        endDate: args.endDate,
        temperatureUnit: args.temperatureUnit,
      });

      // Prefer the location returned by the server (has real DB id + resolved name).
      // Fall back to the client-supplied stub only if the server omits it.
      const resolvedLocation = (result.session.location ?? args.location) as LocationResult;

      const session: WeatherSession = {
        ...result.session,
        location: resolvedLocation,
        records: result.records,
      };

      setActiveSession(session);
      setHistoryRefreshKey((k) => k + 1);

      // Smooth scroll to results section
      setTimeout(() => {
        document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch weather data.';
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHistorySession = async (session: WeatherSession) => {
    try {
      // Fetch fresh data (AI summary may have been generated since last view)
      const fresh = await weatherApi.getSession(session.id);
      setActiveSession(fresh);
    } catch {
      setActiveSession(session);
    }
    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSessionDeleted = () => {
    setActiveSession(null);
    setHistoryRefreshKey((k) => k + 1);
  };

  // Use the location embedded in the active session for map/video requests.
  const sessionLocation = activeSession?.location ?? null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Error toast (top-right, auto-dismisses) */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}

      {/* PM Accelerator banner */}
      <PmAcceleratorBanner />

      {/* Header */}
      <header className="px-4 sm:px-6 py-8 text-center">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-300 mb-2">
          Weather App
        </h1>
        <p className="text-slate-400 text-sm">
          Current · Historical · Forecast — with AI summaries, Maps &amp; Videos
        </p>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 pb-12 space-y-8">
        {/* Search form (city/ZIP/coords + geolocation) */}
        <WeatherSearch onSubmit={handleSearch} loading={loading} onError={showError} />

        {/* Results section */}
        {activeSession && sessionLocation && (
          <section id="results" className="space-y-6">
            {/* Weather records + forecast strip + AI summary */}
            <WeatherResultsPanel
              session={activeSession}
              onSessionDeleted={handleSessionDeleted}
            />

            {/* Map + YouTube side-by-side on large screens */}
            <div className="grid gap-6 lg:grid-cols-2">
              <MapView
                locationId={sessionLocation.id}
                locationName={
                  sessionLocation.resolvedName
                    ? `${sessionLocation.resolvedName}${sessionLocation.country ? ', ' + sessionLocation.country : ''}`
                    : 'Selected Location'
                }
              />
              <YouTubePanel
                locationId={sessionLocation.id}
                locationName={sessionLocation.resolvedName || 'Weather'}
              />
            </div>
          </section>
        )}

        {/* Session history */}
        <section>
          <SessionHistory
            refreshKey={historyRefreshKey}
            onSelectSession={handleSelectHistorySession}
          />
        </section>
      </main>

      <footer className="text-center text-xs text-slate-600 py-6 border-t border-slate-800/50">
        Weather App · PM Accelerator Technical Assessment
      </footer>
    </div>
  );
}
