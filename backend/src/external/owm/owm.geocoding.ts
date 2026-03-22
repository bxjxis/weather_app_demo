import { owmClient } from './owm.client';
import { OWMGeoResult, OWMZipResult } from './owm.types';

export async function geocodeByCity(
  query: string,
  limit = 5,
): Promise<OWMGeoResult[]> {
  const { data } = await owmClient.get<OWMGeoResult[]>('/geo/1.0/direct', {
    params: { q: query, limit },
  });
  return data;
}

export async function geocodeByZip(
  zip: string,
  countryCode = 'US',
): Promise<OWMZipResult> {
  const { data } = await owmClient.get<OWMZipResult>('/geo/1.0/zip', {
    params: { zip: `${zip},${countryCode}` },
  });
  return data;
}

export async function reverseGeocode(
  lat: number,
  lon: number,
  limit = 1,
): Promise<OWMGeoResult[]> {
  const { data } = await owmClient.get<OWMGeoResult[]>('/geo/1.0/reverse', {
    params: { lat, lon, limit },
  });
  return data;
}
