import axios from 'axios';
import type {
  ApiResponse,
  PaginatedData,
  LocationResult,
  WeatherRecord,
  WeatherSession,
  MapsEmbedResult,
  VideoResult,
  PmAcceleratorSection,
} from './types';

const BASE = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001/api/v1';

const http = axios.create({ baseURL: BASE, timeout: 30_000 });

async function get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  const { data } = await http.get<ApiResponse<T>>(path, { params });
  if (!data.success || !data.data) throw new Error(data.error?.message ?? 'API error');
  return data.data;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const { data } = await http.post<ApiResponse<T>>(path, body);
  if (!data.success || !data.data) throw new Error(data.error?.message ?? 'API error');
  return data.data;
}

async function patch<T>(path: string, body: unknown): Promise<T> {
  const { data } = await http.patch<ApiResponse<T>>(path, body);
  if (!data.success || !data.data) throw new Error(data.error?.message ?? 'API error');
  return data.data;
}

async function del<T>(path: string): Promise<T> {
  const { data } = await http.delete<ApiResponse<T>>(path);
  if (!data.success || !data.data) throw new Error(data.error?.message ?? 'API error');
  return data.data;
}

// Location
export const locationApi = {
  search: (q: string, limit = 5) =>
    get<{ results: LocationResult[] }>('/location/search', { q, limit }),
  getById: (id: string) => get<LocationResult>(`/location/${id}`),
};

// Weather
export const weatherApi = {
  create: (body: (
    | { locationId: string }
    | { lat: number; lon: number }
  ) & {
    startDate: string;
    endDate: string;
    temperatureUnit?: string;
  }) =>
    post<{
      session: WeatherSession;
      records: WeatherRecord[];
      recordCount: number;
    }>('/weather', body),

  list: (params: Record<string, unknown>) =>
    get<PaginatedData<WeatherRecord>>('/weather', params),

  listSessions: (params: Record<string, unknown>) =>
    get<PaginatedData<WeatherSession>>('/weather/sessions', params),

  getSession: (sessionId: string) =>
    get<WeatherSession>(`/weather/sessions/${sessionId}`),

  getOne: (id: string) => get<WeatherRecord>(`/weather/${id}`),

  updateNotes: (id: string, notes: string | null) =>
    patch<WeatherRecord>(`/weather/${id}/notes`, { notes }),

  deleteSession: (sessionId: string) =>
    del<{ id: string; deletedAt: string }>(`/weather/sessions/${sessionId}`),

  deleteRecord: (id: string) =>
    del<{ id: string; deletedAt: string }>(`/weather/${id}`),

  exportUrl: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return `${BASE}/weather/export?${qs}`;
  },
};

// Maps
export const mapsApi = {
  embed: (params: Record<string, unknown>) =>
    get<MapsEmbedResult>('/maps/embed', params),
};

// YouTube
export const youtubeApi = {
  search: (params: { locationId?: string; q?: string; maxResults?: number }) =>
    get<{ query: string; videos: VideoResult[] }>('/youtube/search', params),
};

// PM Accelerator Info
export const infoApi = {
  getAll: () => get<{ sections: PmAcceleratorSection[] }>('/info'),
};
