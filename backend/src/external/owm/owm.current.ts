import { owmClient } from './owm.client';
import { OWMCurrentResponse } from './owm.types';

export async function fetchCurrentWeather(
  lat: number,
  lon: number,
  units: string,
): Promise<OWMCurrentResponse> {
  const { data } = await owmClient.get<OWMCurrentResponse>('/data/2.5/weather', {
    params: { lat, lon, units },
  });
  return data;
}
