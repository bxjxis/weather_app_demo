'use client';

import { useEffect, useState } from 'react';
import { youtubeApi } from '@/lib/api';
import type { VideoResult } from '@/lib/types';

interface Props {
  locationId: string;
  locationName: string;
}

export default function YouTubePanel({ locationId, locationName }: Props) {
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    youtubeApi
      .search({ locationId, maxResults: 6 })
      .then((d) => setVideos(d.videos))
      .catch(() => setError('Video search unavailable'))
      .finally(() => setLoading(false));
  }, [locationId]);

  return (
    <div className="card">
      <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
        <span>📺</span> Videos — {locationName}
      </h3>

      {loading && (
        <div className="flex items-center gap-2 text-slate-400 text-sm">
          <span className="animate-spin">↻</span> Loading videos…
        </div>
      )}

      {error && (
        <p className="text-red-400 text-sm">{error}</p>
      )}

      {!loading && !error && videos.length === 0 && (
        <p className="text-slate-500 text-sm">No videos found.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {videos.map((v) => (
          <a
            key={v.videoId}
            href={v.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block rounded-xl overflow-hidden bg-slate-700/50 hover:bg-slate-700 transition-colors"
          >
            <div className="relative aspect-video bg-slate-700">
              {v.thumbnailUrl && (
                <img
                  src={v.thumbnailUrl}
                  alt={v.title}
                  className="w-full h-full object-cover"
                />
              )}
              {/* Play overlay */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                <span className="text-3xl">▶</span>
              </div>
            </div>
            <div className="p-2.5">
              <p className="text-xs font-medium text-white line-clamp-2 leading-snug">
                {v.title}
              </p>
              <p className="text-xs text-slate-500 mt-1">{v.channelTitle}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
