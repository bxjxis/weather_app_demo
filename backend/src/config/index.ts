import 'dotenv/config';

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

function optionalNumber(key: string, fallback: number): number {
  const val = process.env[key];
  return val ? parseInt(val, 10) : fallback;
}

export const config = {
  nodeEnv: optional('NODE_ENV', 'development'),
  port: optionalNumber('PORT', 3001),
  isProduction: optional('NODE_ENV', 'development') === 'production',

  database: {
    url: required('DATABASE_URL'),
  },

  owm: {
    apiKey: required('OWM_API_KEY'),
    baseUrl: optional('OWM_BASE_URL', 'https://api.openweathermap.org'),
    defaultUnits: optional('OWM_DEFAULT_UNITS', 'metric'),
    concurrencyLimit: optionalNumber('OWM_CONCURRENCY_LIMIT', 7),
  },

  youtube: {
    apiKey: required('YOUTUBE_API_KEY'),
    baseUrl: optional('YOUTUBE_BASE_URL', 'https://www.googleapis.com/youtube/v3'),
  },

  maps: {
    apiKey: required('GOOGLE_MAPS_API_KEY'),
    embedBaseUrl: optional(
      'GOOGLE_MAPS_EMBED_BASE_URL',
      'https://www.google.com/maps/embed/v1',
    ),
  },

  ai: {
    provider: optional('AI_PROVIDER', 'openai') as 'openai' | 'gemini',
    model: optional('AI_MODEL', 'gpt-4o-mini'),
    openaiApiKey: process.env['OPENAI_API_KEY'],
    geminiApiKey: process.env['GEMINI_API_KEY'],
  },

  cors: {
    allowedOrigins: optional('CORS_ALLOWED_ORIGINS', 'http://localhost:3000').split(','),
  },

  rateLimit: {
    windowMs: optionalNumber('RATE_LIMIT_WINDOW_MS', 900_000),
    maxRequests: optionalNumber('RATE_LIMIT_MAX_REQUESTS', 100),
  },

  weather: {
    maxDateRangeDays: optionalNumber('MAX_DATE_RANGE_DAYS', 30),
  },

  logLevel: optional('LOG_LEVEL', 'info'),
};
