import axios, { AxiosInstance, AxiosError } from 'axios';
import { config } from '../../config';
import { ExternalApiError } from '../../types/errors';
import { logger } from '../../config/logger';

/** Strip sensitive query params before writing to logs. */
function sanitizeUrl(raw: string | undefined): string {
  if (!raw) return '';
  try {
    const u = new URL(raw);
    // Redact any param that looks like an API key
    ['appid', 'key', 'token', 'apikey', 'api_key'].forEach((p) => {
      if (u.searchParams.has(p)) u.searchParams.set(p, '[REDACTED]');
    });
    return u.toString();
  } catch {
    return raw;
  }
}

export const owmClient: AxiosInstance = axios.create({
  baseURL: config.owm.baseUrl,
  timeout: 10_000,
  params: {
    appid: config.owm.apiKey,
    units: config.owm.defaultUnits,
  },
});

owmClient.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    const status = err.response?.status;
    // Sanitize URL before logging to prevent appid leaking into log storage
    logger.warn('OWM API error', { status, url: sanitizeUrl(err.config?.url) });
    if (status === 404) {
      return Promise.reject(new ExternalApiError('OpenWeatherMap', 404));
    }
    return Promise.reject(new ExternalApiError('OpenWeatherMap', status));
  },
);
