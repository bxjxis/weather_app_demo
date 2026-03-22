'use client';

import { useEffect, useState } from 'react';
import { weatherApi } from '@/lib/api';
import type { WeatherRecord, WeatherSession } from '@/lib/types';
import WeatherCard from './WeatherCard';
import ForecastStrip from './ForecastStrip';

interface Props {
  session: WeatherSession;
  onSessionDeleted: () => void;
}

export default function WeatherResultsPanel({ session: initialSession, onSessionDeleted }: Props) {
  const [session, setSession] = useState(initialSession);
  const [records, setRecords] = useState<WeatherRecord[]>(initialSession.records);
  const [deleting, setDeleting] = useState(false);

  // Poll for AI summary if not yet available.
  // `cancelled` flag guards against calling setSession after unmount.
  useEffect(() => {
    if (session.aiSummary) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      try {
        const fresh = await weatherApi.getSession(session.id);
        if (!cancelled && fresh.aiSummary) {
          setSession(fresh);
          clearInterval(interval);
        }
      } catch {}
    }, 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [session.id, session.aiSummary]);

  const handleRecordDeleted = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleNotesUpdated = (id: string, notes: string | null) => {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, notes } : r)));
  };

  const handleDeleteSession = async () => {
    if (!confirm('Delete this entire weather query session and all its records?')) return;
    setDeleting(true);
    try {
      await weatherApi.deleteSession(session.id);
      onSessionDeleted();
    } finally {
      setDeleting(false);
    }
  };

  const formatExportUrl = (fmt: string) =>
    weatherApi.exportUrl({ format: fmt, sessionId: session.id });

  return (
    <div className="space-y-5">
      {/* Session header */}
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {session.location.resolvedName}
              <span className="text-slate-400 ml-2 text-lg font-normal">{session.location.country}</span>
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {new Date(session.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              {session.startDate !== session.endDate && (
                <> → {new Date(session.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</>
              )}
              <span className="ml-3 text-slate-500">•</span>
              <span className="ml-3">{records.length} day{records.length !== 1 ? 's' : ''}</span>
              <span className="ml-3 text-slate-500">•</span>
              <span className="ml-3">{session.temperatureUnit}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {/* Export buttons */}
            {(['csv', 'json', 'markdown'] as const).map((fmt) => (
              <a
                key={fmt}
                href={formatExportUrl(fmt)}
                download
                className="btn-secondary text-xs py-1.5 px-3"
              >
                ↓ {fmt.toUpperCase()}
              </a>
            ))}
            <button
              onClick={handleDeleteSession}
              disabled={deleting}
              className="btn-danger"
            >
              {deleting ? 'Deleting…' : '🗑 Delete session'}
            </button>
          </div>
        </div>

        {/* AI Summary */}
        {session.aiSummary ? (
          <div className="mt-4 bg-sky-900/30 border border-sky-700/40 rounded-xl p-4">
            <p className="text-xs font-semibold text-sky-400 uppercase tracking-wider mb-2">
              🤖 AI Travel Summary
              {session.aiModel && <span className="ml-2 font-normal text-slate-500">({session.aiModel})</span>}
            </p>
            <p className="text-sm text-slate-200 leading-relaxed">{session.aiSummary}</p>
          </div>
        ) : (
          <div className="mt-4 bg-slate-700/30 border border-slate-600/30 rounded-xl p-3 flex items-center gap-3">
            <span className="text-base animate-spin">↻</span>
            <p className="text-sm text-slate-400">Generating AI travel summary…</p>
          </div>
        )}
      </div>

      {/* 5-day overview strip */}
      {records.length > 0 && (
        <div className="card">
          <ForecastStrip
            records={records}
            unitSymbol={
              session.temperatureUnit === 'FAHRENHEIT' ? '°F'
              : session.temperatureUnit === 'KELVIN' ? 'K'
              : '°C'
            }
          />
        </div>
      )}

      {/* Detailed weather cards grid */}
      {records.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {records.map((record) => (
            <WeatherCard
              key={record.id}
              record={record}
              onDeleted={handleRecordDeleted}
              onNotesUpdated={handleNotesUpdated}
            />
          ))}
        </div>
      ) : (
        <div className="card text-center text-slate-500 py-8">
          All records in this session have been deleted.
        </div>
      )}
    </div>
  );
}
