import { SavedLocation } from '@prisma/client';
import { geocodeByCity, geocodeByZip } from '../external/owm/owm.geocoding';
import { OWMGeoResult } from '../external/owm/owm.types';
import { upsertLocation, findLocationById, searchLocations } from '../repositories/location.repository';
import { fuzzyCorrect, detectInputType } from '../utils/fuzzyMatch';
import { LocationNotFoundError } from '../types/errors';

export interface LocationSearchResult {
  id: string;
  resolvedName: string;
  country: string;
  state: string | null;
  latitude: number;
  longitude: number;
  fuzzyScore?: number;
  suggestion?: string;
}

export async function searchAndResolveLocation(
  query: string,
  limit = 5,
): Promise<LocationSearchResult[]> {
  const inputType = detectInputType(query);

  if (inputType === 'zip') {
    return resolveByZip(query);
  }

  return resolveByCity(query, limit);
}

async function resolveByZip(zip: string): Promise<LocationSearchResult[]> {
  try {
    const result = await geocodeByZip(zip);
    const location = await upsertLocation({
      queryInput: zip,
      resolvedName: result.name,
      country: result.country,
      latitude: result.lat,
      longitude: result.lon,
    });
    return [toSearchResult(location)];
  } catch {
    throw new LocationNotFoundError();
  }
}

async function resolveByCity(
  query: string,
  limit: number,
): Promise<LocationSearchResult[]> {
  const fuzzy = fuzzyCorrect(query);
  const searchQuery = fuzzy.isCorrected ? fuzzy.corrected : query;

  let geoResults: OWMGeoResult[] = [];
  try {
    geoResults = await geocodeByCity(searchQuery, limit);
  } catch {
    // fall through
  }

  if (geoResults.length === 0 && fuzzy.isCorrected) {
    try {
      geoResults = await geocodeByCity(query, limit);
    } catch {
      // fall through
    }
  }

  if (geoResults.length === 0) {
    const cached = await searchLocations(searchQuery, limit);
    if (cached.length === 0) throw new LocationNotFoundError(fuzzy.isCorrected ? fuzzy.corrected : undefined);
    return cached.map(toSearchResult);
  }

  const saved = await Promise.all(
    geoResults.map((r) =>
      upsertLocation({
        queryInput: query,
        resolvedName: r.name,
        country: r.country,
        state: r.state ?? null,
        latitude: r.lat,
        longitude: r.lon,
      }),
    ),
  );

  return saved.map((loc, i) => ({
    ...toSearchResult(loc),
    ...(fuzzy.isCorrected && i === 0 ? { suggestion: `Did you mean: ${fuzzy.corrected}?` } : {}),
  }));
}

export async function getLocationById(id: string): Promise<SavedLocation> {
  const location = await findLocationById(id);
  if (!location) throw new LocationNotFoundError();
  return location;
}

function toSearchResult(loc: SavedLocation): LocationSearchResult {
  return {
    id: loc.id,
    resolvedName: loc.resolvedName,
    country: loc.country,
    state: loc.state,
    latitude: loc.latitude,
    longitude: loc.longitude,
  };
}
