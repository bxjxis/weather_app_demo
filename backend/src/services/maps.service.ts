import { buildMapsEmbedUrl } from '../external/google-maps/maps.client';
import { MapsEmbedResult } from '../external/google-maps/maps.types';
import { findLocationById } from '../repositories/location.repository';
import { MissingLocationError, LocationNotFoundError } from '../types/errors';

export async function getMapsEmbed(opts: {
  locationId?: string;
  lat?: number;
  lng?: number;
  zoom?: number;
  mapType?: 'roadmap' | 'satellite' | 'terrain';
}): Promise<MapsEmbedResult> {
  let lat: number;
  let lon: number;
  let name = '';

  if (opts.locationId) {
    const loc = await findLocationById(opts.locationId);
    if (!loc) throw new LocationNotFoundError();
    lat = loc.latitude;
    lon = loc.longitude;
    name = `${loc.resolvedName}, ${loc.country}`;
  } else if (opts.lat !== undefined && opts.lng !== undefined) {
    lat = opts.lat;
    lon = opts.lng;
  } else {
    throw new MissingLocationError();
  }

  return buildMapsEmbedUrl({
    lat,
    lon,
    zoom: opts.zoom,
    mapType: opts.mapType,
    locationName: name,
  });
}
