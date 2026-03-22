import { WeatherRecord, SavedLocation, WeatherQuerySession } from '@prisma/client';
import { format } from 'date-fns';

type RecordWithRelations = WeatherRecord & {
  location: SavedLocation;
  session: WeatherQuerySession;
};

const CSV_HEADERS = [
  'id',
  'session_id',
  'location_name',
  'country',
  'target_date',
  'data_source',
  'temperature',
  'temperature_unit',
  'feels_like',
  'humidity_pct',
  'pressure_hpa',
  'wind_speed_ms',
  'wind_degree',
  'wind_gust_ms',
  'cloud_cover_pct',
  'uv_index',
  'precipitation_mm',
  'condition_main',
  'condition_description',
  'icon_code',
  'sunrise',
  'sunset',
  'notes',
  'fetched_at',
];

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function recordsToCsv(records: RecordWithRelations[]): string {
  const rows: string[] = [CSV_HEADERS.join(',')];

  for (const r of records) {
    const row = [
      r.id,
      r.sessionId,
      r.location.resolvedName,
      r.location.country,
      format(r.targetDate, 'yyyy-MM-dd'),
      r.dataSource,
      r.temperatureValue,
      r.temperatureUnit,
      r.feelsLike ?? '',
      r.humidity,
      r.pressure,
      r.windSpeed,
      r.windDegree ?? '',
      r.windGust ?? '',
      r.cloudCover ?? '',
      r.uvIndex ?? '',
      r.precipitation ?? '',
      r.weatherMain,
      r.weatherDescription,
      r.weatherIconCode,
      r.sunriseAt ? format(r.sunriseAt, "yyyy-MM-dd'T'HH:mm:ss'Z'") : '',
      r.sunsetAt ? format(r.sunsetAt, "yyyy-MM-dd'T'HH:mm:ss'Z'") : '',
      r.notes ?? '',
      format(r.fetchedAt, "yyyy-MM-dd'T'HH:mm:ss'Z'"),
    ].map(escapeCsv);

    rows.push(row.join(','));
  }

  return rows.join('\n');
}
