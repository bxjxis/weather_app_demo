import axios, { AxiosInstance, AxiosError } from 'axios';
import { config } from '../../config';
import { ExternalApiError } from '../../types/errors';
import { logger } from '../../config/logger';

function sanitizeUrl(raw: string | undefined): string {
  if (!raw) return '';
  try {
    const u = new URL(raw);
    ['key', 'token', 'apikey', 'api_key', 'appid'].forEach((p) => {
      if (u.searchParams.has(p)) u.searchParams.set(p, '[REDACTED]');
    });
    return u.toString();
  } catch {
    return raw;
  }
}

export const youtubeClient: AxiosInstance = axios.create({
  baseURL: config.youtube.baseUrl,
  timeout: 8_000,
  params: { key: config.youtube.apiKey },
});

youtubeClient.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    const status = err.response?.status;
    logger.warn('YouTube API error', { status, url: sanitizeUrl(err.config?.url) });
    return Promise.reject(new ExternalApiError('YouTube', status));
  },
);
