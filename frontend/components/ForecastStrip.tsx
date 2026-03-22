'use client';

import { format } from 'date-fns';
import type { WeatherRecord } from '@/lib/types';
import { getWeatherIcon, owmIconUrl } from '@/lib/weatherIcons';

interface Props {
  records: WeatherRecord[];
  /** Symbol to append to temperature value (°C / °F / K). */
  unitSymbol: string;
}

/**
 * Horizontal scrollable forecast strip.
 * Renders one tile per WeatherRecord sorted by targetDate.
 * Highlights today's record with a sky-blue ring.
 */
export default function ForecastStrip({ records, unitSymbol }: Props) {
  if (records.length === 0) return null;

  // Sort records chronologically
  const sorted = [...records].sort(
    (a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime(),
  );

  const todayStr = new Date().toISOString().split('T')[0]!;

  return (
    <div className="w-full">
      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-0.5">
        {records.length === 1 ? 'Weather Summary' : `${records.length}-Day Overview`}
      </h3>

      {/* Scrollable tile row */}
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory">
        {sorted.map((record) => {
          const icon = getWeatherIcon(record.weatherIconCode);
          const iconUrl = record.weatherIconCode ? owmIconUrl(record.weatherIconCode) : null;
          const recordDateStr = record.targetDate.split('T')[0]!;
          const isToday = recordDateStr === todayStr;
          const dayLabel = isToday
            ? 'Today'
            : format(new Date(record.targetDate + 'T12:00:00'), 'EEE d');

          return (
            <div
              key={record.id}
              className={`
                snap-start flex-shrink-0 flex flex-col items-center gap-1.5
                bg-gradient-to-b ${icon.bgClass}
                border rounded-2xl px-4 py-3 min-w-[88px] text-center
                transition-transform hover:scale-105
                ${isToday ? 'border-sky-500/70 shadow-sky-500/20 shadow-md' : 'border-slate-700/50'}
              `}
            >
              {/* Day label */}
              <span className={`text-xs font-semibold ${isToday ? 'text-sky-300' : 'text-slate-400'}`}>
                {dayLabel}
              </span>

              {/* Weather icon (OWM image or emoji fallback) */}
              {iconUrl ? (
                <img
                  src={iconUrl}
                  alt={record.weatherDescription}
                  className="w-10 h-10 -my-1"
                />
              ) : (
                <span className="text-2xl">{icon.emoji}</span>
              )}

              {/* Temperature */}
              <span className="text-base font-bold text-white leading-none">
                {Math.round(record.temperatureValue)}{unitSymbol}
              </span>

              {/* Short condition label (max 2 words to keep tile narrow) */}
              <span className="text-[10px] text-slate-400 leading-tight text-center capitalize">
                {record.weatherDescription}
              </span>

              {/* Humidity */}
              {record.humidity != null && (
                <span className="text-[10px] text-blue-400">
                  💧 {record.humidity}%
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
