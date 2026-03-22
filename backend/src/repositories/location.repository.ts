import { SavedLocation } from '@prisma/client';
import { prisma } from '../config/database';

export async function findLocationById(id: string): Promise<SavedLocation | null> {
  return prisma.savedLocation.findUnique({ where: { id } });
}

export async function findLocationByCoords(
  lat: number,
  lon: number,
  precision = 4,
): Promise<SavedLocation | null> {
  const factor = Math.pow(10, precision);
  const roundedLat = Math.round(lat * factor) / factor;
  const roundedLon = Math.round(lon * factor) / factor;

  return prisma.savedLocation.findFirst({
    where: {
      latitude: { gte: roundedLat - 0.0001, lte: roundedLat + 0.0001 },
      longitude: { gte: roundedLon - 0.0001, lte: roundedLon + 0.0001 },
    },
  });
}

export async function upsertLocation(data: {
  queryInput: string;
  resolvedName: string;
  country: string;
  state?: string | null;
  latitude: number;
  longitude: number;
}): Promise<SavedLocation> {
  const existing = await findLocationByCoords(data.latitude, data.longitude);
  if (existing) return existing;

  return prisma.savedLocation.create({ data });
}

export async function searchLocations(query: string, limit = 10): Promise<SavedLocation[]> {
  return prisma.savedLocation.findMany({
    where: {
      resolvedName: { contains: query, mode: 'insensitive' },
    },
    orderBy: { resolvedName: 'asc' },
    take: limit,
  });
}
