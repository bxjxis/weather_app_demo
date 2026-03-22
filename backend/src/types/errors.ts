export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(details?: unknown) {
    super('VALIDATION_ERROR', 400, 'Validation failed', details);
    this.name = 'ValidationError';
  }
}

export class InvalidDateRangeError extends AppError {
  constructor(message = 'Invalid date range') {
    super('INVALID_DATE_RANGE', 400, message);
    this.name = 'InvalidDateRangeError';
  }
}

export class LocationNotFoundError extends AppError {
  constructor(suggestion?: string) {
    super(
      'LOCATION_NOT_FOUND',
      404,
      suggestion
        ? `Location not found. Did you mean: ${suggestion}?`
        : 'Location not found. Please check your input and try again.',
    );
    this.name = 'LocationNotFoundError';
  }
}

export class WeatherRecordNotFoundError extends AppError {
  constructor() {
    super('WEATHER_RECORD_NOT_FOUND', 404, 'Weather record not found');
    this.name = 'WeatherRecordNotFoundError';
  }
}

export class SessionNotFoundError extends AppError {
  constructor() {
    super('SESSION_NOT_FOUND', 404, 'Weather query session not found');
    this.name = 'SessionNotFoundError';
  }
}

export class ExternalApiError extends AppError {
  constructor(service: string, status?: number) {
    super(
      'EXTERNAL_API_ERROR',
      502,
      `External API error from ${service}${status ? ` (HTTP ${status})` : ''}`,
    );
    this.name = 'ExternalApiError';
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super('RATE_LIMIT_EXCEEDED', 429, 'Too many requests. Please try again later.');
    this.name = 'RateLimitError';
  }
}

export class MissingLocationError extends AppError {
  constructor() {
    super('MISSING_LOCATION', 400, 'Provide either locationId or lat + lng');
    this.name = 'MissingLocationError';
  }
}
