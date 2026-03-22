import { searchYouTube } from '../external/youtube/youtube.search';
import { VideoResult } from '../external/youtube/youtube.types';
import { findLocationById } from '../repositories/location.repository';
import { LocationNotFoundError } from '../types/errors';

export async function searchVideosForLocation(opts: {
  locationId?: string;
  q?: string;
  maxResults?: number;
}): Promise<{ query: string; videos: VideoResult[] }> {
  let query: string;

  if (opts.locationId) {
    const loc = await findLocationById(opts.locationId);
    if (!loc) throw new LocationNotFoundError();
    query = opts.q ?? `${loc.resolvedName} ${loc.country} weather travel`;
  } else if (opts.q) {
    query = opts.q;
  } else {
    throw new Error('Provide locationId or q');
  }

  const videos = await searchYouTube(query, opts.maxResults ?? 5);
  return { query, videos };
}
