'use client';

import { useEffect, useState } from 'react';
import { mapsApi } from '@/lib/api';
import type { MapsEmbedResult } from '@/lib/types';

interface Props {
  locationId: string;
  locationName: string;
}

export default function MapView({ locationId, locationName }: Props) {
  const [embedData, setEmbedData] = useState<MapsEmbedResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mapType, setMapType] = useState<'roadmap' | 'satellite' | 'terrain'>('roadmap');
  const [zoom, setZoom] = useState(11);

  useEffect(() => {
    setLoading(true);
    setError('');
    mapsApi
      .embed({ locationId, zoom, mapType })
      .then(setEmbedData)
      .catch(() => setError('Map unavailable'))
      .finally(() => setLoading(false));
  }, [locationId, zoom, mapType]);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <span>🗺</span> {locationName}
        </h3>
        <div className="flex gap-2 flex-wrap">
          {(['roadmap', 'satellite', 'terrain'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setMapType(t)}
              className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                mapType === t
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {t[0]!.toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Zoom control */}
      <div className="flex items-center gap-3 mb-3 text-xs text-slate-400">
        <span>Zoom</span>
        <input
          type="range"
          min={6}
          max={18}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="w-24 accent-sky-500"
        />
        <span className="w-4 text-slate-200">{zoom}</span>
      </div>

      <div className="relative rounded-xl overflow-hidden bg-slate-700 aspect-video">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-400">
            <span className="animate-spin text-2xl mr-2">↻</span> Loading map…
          </div>
        )}
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center text-red-400 text-sm">
            {error}
          </div>
        ) : embedData ? (
          <iframe
            src={embedData.embedUrl}
            title={`Map of ${locationName}`}
            className="w-full h-full"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : null}
      </div>
    </div>
  );
}
