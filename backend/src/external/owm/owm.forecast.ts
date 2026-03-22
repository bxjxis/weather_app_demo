import { owmClient } from './owm.client';
import { OWMForecastResponse, OWMForecastDailyResponse } from './owm.types';

export async function fetchForecast(
  lat: number,
  lon: number,
  units: string,
): Promise<OWMForecastResponse> {
  const { data } = await owmClient.get<OWMForecastResponse>('/data/2.5/forecast', {
    params: { lat, lon, units, cnt: 40 },
  });
  return data;
}

export async function fetchForecastDaily(
  lat: number,
  lon: number,
  units: string,
  cnt: number,
): Promise<OWMForecastDailyResponse> {
  const { data } = await owmClient.get<OWMForecastDailyResponse>('/data/2.5/forecast/daily', {
    params: { lat, lon, units, cnt },
  });
  return data;
}
