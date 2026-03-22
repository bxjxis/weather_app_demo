'use client';

import { useEffect, useState } from 'react';
import { weatherApi } from '@/lib/api';
import type { WeatherSession } from '@/lib/types';

interface Props {
  refreshKey: number;
  onSelectSession: (session: WeatherSession) => void;
}

export default function SessionHistory({ refreshKey, onSelectSession }: Props) {
  const [sessions, setSessions] = useState<WeatherSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const res = await weatherApi.listSessions({ page: p, limit: 10 });
      setSessions(res.items);
      setTotalPages(res.pagination.totalPages);
      setPage(p);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, [refreshKey]);

  if (loading) {
    return (
      <div className="card flex items-center gap-2 text-slate-400 text-sm">
        <span className="animate-spin">↻</span> Loading history…
      </div>
    );
  }

  if (!sessions.length) {
    return (
      <div className="card text-center text-slate-500 py-6">
        No previous queries yet. Search for a location above to get started.
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
        <span>🕒</span> Query History
      </h3>

      <ul className="divide-y divide-slate-700/50">
        {sessions.map((s) => (
          <li key={s.id} className="py-3 first:pt-0 last:pb-0">
            <button
              onClick={() => onSelectSession(s)}
              className="w-full text-left group hover:bg-slate-700/40 -mx-2 px-2 py-1 rounded-lg transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-white group-hover:text-sky-300 transition-colors truncate">
                    {s.location.resolvedName}, {s.location.country}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {new Date(s.startDate).toLocaleDateString()} → {new Date(s.endDate).toLocaleDateString()}
                    <span className="mx-2 text-slate-600">•</span>
                    {s.records.length} day{s.records.length !== 1 ? 's' : ''}
                    <span className="mx-2 text-slate-600">•</span>
                    {s.temperatureUnit}
                  </p>
                  {s.aiSummary && (
                    <p className="text-xs text-sky-400/80 mt-1 line-clamp-1 italic">
                      🤖 {s.aiSummary}
                    </p>
                  )}
                </div>
                <span className="text-xs text-slate-500 flex-shrink-0 mt-1">
                  {new Date(s.createdAt).toLocaleDateString()}
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4 pt-4 border-t border-slate-700/50">
          <button
            onClick={() => load(page - 1)}
            disabled={page <= 1}
            className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40"
          >
            ←
          </button>
          <span className="text-sm text-slate-400">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => load(page + 1)}
            disabled={page >= totalPages}
            className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
