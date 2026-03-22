export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: { code: string; message: string; details?: unknown } | null;
  meta: { timestamp: string; requestId: string };
}

export interface PaginatedData<T> {
  items: T[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface LocationResult {
  id: string;
  resolvedName: string;
  country: string;
  state: string | null;
  latitude: number;
  longitude: number;
  suggestion?: string;
}

export interface WeatherRecord {
  id: string;
  sessionId: string;
  locationId: string;
  dataSource: 'CURRENT' | 'HISTORICAL' | 'FORECAST';
  targetDate: string;
  fetchedAt: string;
  temperatureValue: number;
  temperatureUnit: 'CELSIUS' | 'FAHRENHEIT' | 'KELVIN';
  feelsLike: number | null;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windDegree: number | null;
  windGust: number | null;
  visibility: number | null;
  cloudCover: number | null;
  uvIndex: number | null;
  precipitation: number | null;
  weatherMain: string;
  weatherDescription: string;
  weatherIconCode: string;
  sunriseAt: string | null;
  sunsetAt: string | null;
  notes: string | null;
  deletedAt: string | null;
}

export interface WeatherSession {
  id: string;
  locationId: string;
  startDate: string;
  endDate: string;
  temperatureUnit: 'CELSIUS' | 'FAHRENHEIT' | 'KELVIN';
  aiSummary: string | null;
  aiModel: string | null;
  createdAt: string;
  location: LocationResult;
  records: WeatherRecord[];
}

export interface MapsEmbedResult {
  embedUrl: string;
  location: { name: string; latitude: number; longitude: number };
}

export interface VideoResult {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  thumbnailUrl: string;
  publishedAt: string;
  watchUrl: string;
}

export interface PmAcceleratorSection {
  id: number;
  title: string;
  body: string;
  linkUrl: string | null;
  sortOrder: number;
}
