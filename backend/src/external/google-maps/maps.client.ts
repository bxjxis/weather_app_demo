import { config } from '../../config';
import { MapsEmbedOptions, MapsEmbedResult } from './maps.types';

/**
 * SECURITY NOTE — Maps Embed API key exposure:
 * The Maps Embed API requires the key to be present in the iframe `src` URL.
 * There is no server-side proxy alternative for this API.
 * Mitigation: In Google Cloud Console → Credentials, restrict this key to
 * specific HTTP referrers (your production domain only). This prevents the
 * key from being usable on any other origin even if it is read from the page.
 */
export function buildMapsEmbedUrl(options: MapsEmbedOptions): MapsEmbedResult {
  const { lat, lon, zoom = 12, mapType = 'roadmap', locationName = '' } = options;

  const params = new URLSearchParams({
    key: config.maps.apiKey,
    q: `${lat},${lon}`,
    zoom: String(zoom),
    maptype: mapType,
  });

  const embedUrl = `${config.maps.embedBaseUrl}/place?${params.toString()}`;

  return {
    embedUrl,
    location: {
      name: locationName,
      latitude: lat,
      longitude: lon,
    },
  };
}
