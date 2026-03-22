import pLimit from 'p-limit';
import { Prisma, TemperatureUnit, WeatherDataSource } from '@prisma/client';
import { format, startOfDay } from 'date-fns';

import { config } from '../config';
import { fetchCurrentWeather } from '../external/owm/owm.current';
import { fetchForecast, fetchForecastDaily } from '../external/owm/owm.forecast';
import { fetchHistoricalWeather } from '../external/owm/owm.historical';
import {
  OWMCurrentResponse,
  OWMForecastItem,
  OWMHourlyData,
  OWMForecastDailyItem,
} from '../external/owm/owm.types';

import { findLocationById, upsertLocation } from '../repositories/location.repository';
import { reverseGeocode } from '../external/owm/owm.geocoding';
import { createSession, findSessionById, SessionWithRelations } from '../repositories/weatherQuery.repository';
import { createManyRecords } from '../repositories/weather.repository';

import {
  classifyDate,
  expandDateRange,
  isValidDateRange,
  isBeforeOWMHistoricalLimit,
  isAfterOWMForecastLimit,
  parseLocalDate,
} from '../utils/dateUtils';
import {
  InvalidDateRangeError,
  LocationNotFoundError,
  SessionNotFoundError,
} from '../types/errors';
import { aiSummaryService } from './aiSummary.service';

const OWM_UNITS_MAP: Record<TemperatureUnit, string> = {
  CELSIUS: 'metric',
  FAHRENHEIT: 'imperial',
  KELVIN: 'standard',
};

export async function createWeatherSession(input: {
  locationId?: string;
  lat?: number;
  lon?: number;
  startDate: string;
  endDate: string;
  temperatureUnit: TemperatureUnit;
}): Promise<SessionWithRelations> {
  // Resolve location: either by stored ID or by raw coordinates (reverse geocoded)
  let location: Awaited<ReturnType<typeof findLocationById>>;

  if (input.locationId) {
    location = await findLocationById(input.locationId);
    if (!location) throw new LocationNotFoundError();
  } else {
    // lat/lon path: reverse geocode to get a human-readable name, then upsert
    const lat = input.lat!;
    const lon = input.lon!;
    let resolvedName = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    let country = '';
    let state: string | null = null;
    try {
      const geoResults = await reverseGeocode(lat, lon, 1);
      if (geoResults[0]) {
        resolvedName = geoResults[0].name;
        country = geoResults[0].country;
        state = geoResults[0].state ?? null;
      }
    } catch {
      // Reverse geocode is best-effort; fall back to coordinate string
    }
    location = await upsertLocation({
      queryInput: `${lat},${lon}`,
      resolvedName,
      country,
      state,
      latitude: lat,
      longitude: lon,
    });
  }

  const start = parseLocalDate(input.startDate);
  const end = parseLocalDate(input.endDate);

  if (!isValidDateRange(start, end, config.weather.maxDateRangeDays)) {
    throw new InvalidDateRangeError(
      `Date range must be between 1 and ${config.weather.maxDateRangeDays} days, with startDate ≤ endDate`,
    );
  }

  const dates = expandDateRange(start, end);

  for (const d of dates) {
    if (isBeforeOWMHistoricalLimit(d)) {
      throw new InvalidDateRangeError('Dates before 1979-01-01 are not supported by the historical API');
    }
    if (isAfterOWMForecastLimit(d)) {
      throw new InvalidDateRangeError('Dates more than 16 days in the future are not supported');
    }
  }

  const session = await createSession({
    locationId: location.id,
    startDate: start,
    endDate: end,
    temperatureUnit: input.temperatureUnit,
  });

  const owmUnits = OWM_UNITS_MAP[input.temperatureUnit];
  const limit = pLimit(config.owm.concurrencyLimit);

  const recordDataList = await Promise.all(
    dates.map((date) =>
      limit(() => fetchOneDay(date, location.latitude, location.longitude, owmUnits)),
    ),
  );

  const records: Prisma.WeatherRecordCreateManyInput[] = recordDataList.map((rd) => ({
    sessionId: session.id,
    locationId: location!.id,
    dataSource: rd.dataSource,
    targetDate: rd.targetDate,
    temperatureValue: rd.temperatureValue,
    temperatureUnit: input.temperatureUnit,
    feelsLike: rd.feelsLike,
    humidity: rd.humidity,
    pressure: rd.pressure,
    windSpeed: rd.windSpeed,
    windDegree: rd.windDegree,
    windGust: rd.windGust,
    visibility: rd.visibility,
    cloudCover: rd.cloudCover,
    uvIndex: rd.uvIndex,
    precipitation: rd.precipitation,
    weatherMain: rd.weatherMain,
    weatherDescription: rd.weatherDescription,
    weatherIconCode: rd.weatherIconCode,
    sunriseAt: rd.sunriseAt,
    sunsetAt: rd.sunsetAt,
  }));

  await createManyRecords(records);

  const fullSession = await findSessionById(session.id);
  if (!fullSession) throw new SessionNotFoundError();

  // Fire AI summary async — non-blocking; log failures for observability
  aiSummaryService.generateAndSave(fullSession).catch((err) => {
    const { logger } = require('../config/logger');
    logger.warn('AI summary fire-and-forget failure', { sessionId: fullSession.id, err });
  });

  return fullSession;
}

// ─────────────────────────────────────────────────────────
// Per-day fetch logic
// ─────────────────────────────────────────────────────────

interface DayWeatherData {
  dataSource: WeatherDataSource;
  targetDate: Date;
  temperatureValue: number;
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
  sunriseAt: Date | null;
  sunsetAt: Date | null;
}

async function fetchOneDay(
  date: Date,
  lat: number,
  lon: number,
  units: string,
): Promise<DayWeatherData> {
  const classification = classifyDate(date);

  switch (classification) {
    case 'current': {
      const raw = await fetchCurrentWeather(lat, lon, units);
      return mapCurrent(raw, date);
    }
    case 'historical': {
      const raw = await fetchHistoricalWeather(lat, lon, date, units);
      return mapHistorical(raw, date);
    }
    case 'forecast_short': {
      const raw = await fetchForecast(lat, lon, units);
      return mapForecastItem(findNearestForecastItem(raw.list, date), raw.city, date);
    }
    case 'forecast_long': {
      const raw = await fetchForecastDaily(lat, lon, units, 16);
      return mapForecastDailyItem(findNearestDailyItem(raw.list, date), date);
    }
  }
}

function findNearestForecastItem(
  items: OWMForecastItem[],
  targetDate: Date,
): OWMForecastItem {
  const targetNoon = new Date(Date.UTC(
    targetDate.getUTCFullYear(),
    targetDate.getUTCMonth(),
    targetDate.getUTCDate(),
    12,
  )).getTime() / 1000;

  return items.reduce((best, item) =>
    Math.abs(item.dt - targetNoon) < Math.abs(best.dt - targetNoon) ? item : best,
  );
}

function findNearestDailyItem(
  items: OWMForecastDailyItem[],
  targetDate: Date,
): OWMForecastDailyItem {
  const targetTs = Math.floor(startOfDay(targetDate).getTime() / 1000);
  return items.reduce((best, item) =>
    Math.abs(item.dt - targetTs) < Math.abs(best.dt - targetTs) ? item : best,
  );
}

function mapCurrent(r: OWMCurrentResponse, date: Date): DayWeatherData {
  return {
    dataSource: 'CURRENT',
    targetDate: date,
    temperatureValue: r.main.temp,
    feelsLike: r.main.feels_like,
    humidity: r.main.humidity,
    pressure: r.main.pressure,
    windSpeed: r.wind.speed,
    windDegree: r.wind.deg ?? null,
    windGust: r.wind.gust ?? null,
    visibility: r.visibility ?? null,
    cloudCover: r.clouds.all,
    uvIndex: null,
    precipitation: r.rain?.['1h'] ?? r.snow?.['1h'] ?? null,
    weatherMain: r.weather[0]?.main ?? '',
    weatherDescription: r.weather[0]?.description ?? '',
    weatherIconCode: r.weather[0]?.icon ?? '',
    sunriseAt: new Date(r.sys.sunrise * 1000),
    sunsetAt: new Date(r.sys.sunset * 1000),
  };
}

function mapHistorical(r: OWMHourlyData, date: Date): DayWeatherData {
  return {
    dataSource: 'HISTORICAL',
    targetDate: date,
    temperatureValue: r.temp,
    feelsLike: r.feels_like,
    humidity: r.humidity,
    pressure: r.pressure,
    windSpeed: r.wind_speed,
    windDegree: r.wind_deg ?? null,
    windGust: r.wind_gust ?? null,
    visibility: r.visibility ?? null,
    cloudCover: r.clouds,
    uvIndex: r.uvi,
    precipitation: r.rain?.['1h'] ?? r.snow?.['1h'] ?? null,
    weatherMain: r.weather[0]?.main ?? '',
    weatherDescription: r.weather[0]?.description ?? '',
    weatherIconCode: r.weather[0]?.icon ?? '',
    sunriseAt: null,
    sunsetAt: null,
  };
}

function mapForecastItem(
  r: OWMForecastItem,
  city: { sunrise: number; sunset: number },
  date: Date,
): DayWeatherData {
  return {
    dataSource: 'FORECAST',
    targetDate: date,
    temperatureValue: r.main.temp,
    feelsLike: r.main.feels_like,
    humidity: r.main.humidity,
    pressure: r.main.pressure,
    windSpeed: r.wind.speed,
    windDegree: r.wind.deg ?? null,
    windGust: r.wind.gust ?? null,
    visibility: r.visibility ?? null,
    cloudCover: r.clouds.all,
    uvIndex: null,
    precipitation: r.rain?.['3h'] ?? r.snow?.['3h'] ?? null,
    weatherMain: r.weather[0]?.main ?? '',
    weatherDescription: r.weather[0]?.description ?? '',
    weatherIconCode: r.weather[0]?.icon ?? '',
    sunriseAt: new Date(city.sunrise * 1000),
    sunsetAt: new Date(city.sunset * 1000),
  };
}

function mapForecastDailyItem(r: OWMForecastDailyItem, date: Date): DayWeatherData {
  return {
    dataSource: 'FORECAST',
    targetDate: date,
    temperatureValue: r.temp.day,
    feelsLike: r.feels_like.day,
    humidity: r.humidity,
    pressure: r.pressure,
    windSpeed: r.speed,
    windDegree: r.deg ?? null,
    windGust: r.gust ?? null,
    visibility: null,
    cloudCover: r.clouds,
    uvIndex: r.uvi,
    precipitation: r.rain ?? r.snow ?? null,
    weatherMain: r.weather[0]?.main ?? '',
    weatherDescription: r.weather[0]?.description ?? '',
    weatherIconCode: r.weather[0]?.icon ?? '',
    sunriseAt: new Date(r.sunrise * 1000),
    sunsetAt: new Date(r.sunset * 1000),
  };
}
