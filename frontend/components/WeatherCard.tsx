'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { weatherApi } from '@/lib/api';
import type { WeatherRecord } from '@/lib/types';

interface Props {
  record: WeatherRecord;
  onDeleted: (id: string) => void;
  onNotesUpdated: (id: string, notes: string | null) => void;
}

const unitSymbol = (u: string) => (u === 'FAHRENHEIT' ? '°F' : u === 'KELVIN' ? 'K' : '°C');

const sourceClass: Record<string, string> = {
  CURRENT: 'badge-current',
  HISTORICAL: 'badge-historical',
  FORECAST: 'badge-forecast',
};

export default function WeatherCard({ record, onDeleted, onNotesUpdated }: Props) {
  const [notes, setNotes] = useState(record.notes ?? '');
  const [editingNotes, setEditingNotes] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [inlineError, setInlineError] = useState('');
  const sym = unitSymbol(record.temperatureUnit);

  const saveNotes = async () => {
    setSavingNotes(true);
    setInlineError('');
    try {
      await weatherApi.updateNotes(record.id, notes || null);
      onNotesUpdated(record.id, notes || null);
      setEditingNotes(false);
    } catch {
      setInlineError('Failed to save note. Please try again.');
    } finally {
      setSavingNotes(false);
    }
  };

  const deleteRecord = async () => {
    if (!confirm('Delete this record?')) return;
    setDeleting(true);
    setInlineError('');
    try {
      await weatherApi.deleteRecord(record.id);
      onDeleted(record.id);
    } catch {
      setInlineError('Failed to delete record. Please try again.');
      setDeleting(false);
    }
  };

  const iconUrl = record.weatherIconCode
    ? `https://openweathermap.org/img/wn/${record.weatherIconCode}@2x.png`
    : null;

  return (
    <div className="card hover:border-slate-600/70 transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="text-sm font-bold text-slate-300">
            {/* Append T12:00:00 to avoid off-by-one day for UTC- timezones */}
            {format(new Date(record.targetDate.replace(/T.*/, '') + 'T12:00:00'), 'EEE, MMM d, yyyy')}
          </p>
          <span className={`badge mt-1 ${sourceClass[record.dataSource] ?? ''}`}>
            {record.dataSource}
          </span>
        </div>
        {iconUrl && (
          <img src={iconUrl} alt={record.weatherDescription} className="w-14 h-14 -mt-2 -mr-1" />
        )}
      </div>

      {/* Temperature */}
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-4xl font-extrabold text-white tracking-tight">
          {Math.round(record.temperatureValue)}{sym}
        </span>
        {record.feelsLike != null && (
          <span className="text-sm text-slate-400">
            feels like {Math.round(record.feelsLike)}{sym}
          </span>
        )}
      </div>
      <p className="capitalize text-slate-300 text-sm mb-3">{record.weatherDescription}</p>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-400">
        <span>💧 Humidity: <b className="text-slate-200">{record.humidity}%</b></span>
        <span>🌬 Wind: <b className="text-slate-200">{record.windSpeed} m/s</b></span>
        <span>📊 Pressure: <b className="text-slate-200">{record.pressure} hPa</b></span>
        {record.cloudCover != null && (
          <span>☁️ Clouds: <b className="text-slate-200">{record.cloudCover}%</b></span>
        )}
        {record.uvIndex != null && (
          <span>☀️ UV Index: <b className="text-slate-200">{record.uvIndex}</b></span>
        )}
        {record.precipitation != null && (
          <span>🌧 Precip: <b className="text-slate-200">{record.precipitation} mm</b></span>
        )}
        {record.visibility != null && (
          <span>👁 Visibility: <b className="text-slate-200">{(record.visibility / 1000).toFixed(1)} km</b></span>
        )}
        {record.windGust != null && (
          <span>💨 Gust: <b className="text-slate-200">{record.windGust} m/s</b></span>
        )}
      </div>

      {/* Sunrise / Sunset */}
      {(record.sunriseAt || record.sunsetAt) && (
        <div className="flex gap-4 mt-3 text-xs text-slate-400">
          {record.sunriseAt && (
            <span>🌅 {format(new Date(record.sunriseAt), 'HH:mm')}</span>
          )}
          {record.sunsetAt && (
            <span>🌇 {format(new Date(record.sunsetAt), 'HH:mm')}</span>
          )}
        </div>
      )}

      {/* Notes */}
      <div className="mt-3 pt-3 border-t border-slate-700/50">
        {/* Inline error message for save/delete failures */}
        {inlineError && (
          <p className="text-xs text-red-400 mb-2">{inlineError}</p>
        )}
        {editingNotes ? (
          <div className="space-y-2">
            <textarea
              className="input text-sm resize-none"
              rows={2}
              placeholder="Add a note…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
            />
            <div className="flex gap-2">
              <button
                onClick={saveNotes}
                disabled={savingNotes}
                className="btn-primary text-xs py-1.5 px-3"
              >
                {savingNotes ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={() => setEditingNotes(false)}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2">
            {record.notes ? (
              <p className="text-xs text-slate-400 italic flex-1">"{record.notes}"</p>
            ) : (
              <span className="text-xs text-slate-600">No notes</span>
            )}
            <div className="flex gap-1.5 flex-shrink-0">
              <button
                onClick={() => setEditingNotes(true)}
                className="text-xs text-sky-400 hover:text-sky-300 transition-colors"
                title="Edit notes"
              >
                ✏️
              </button>
              <button
                onClick={deleteRecord}
                disabled={deleting}
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
                title="Delete"
              >
                🗑️
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
