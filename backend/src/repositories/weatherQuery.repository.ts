import { WeatherQuerySession, Prisma } from '@prisma/client';
import { prisma } from '../config/database';

const sessionWithRelations = {
  location: true,
  records: {
    where: { deletedAt: null },
    orderBy: { targetDate: 'asc' as const },
  },
} satisfies Prisma.WeatherQuerySessionInclude;

export type SessionWithRelations = Prisma.WeatherQuerySessionGetPayload<{
  include: typeof sessionWithRelations;
}>;

export async function createSession(data: {
  locationId: string;
  startDate: Date;
  endDate: Date;
  temperatureUnit: string;
}): Promise<WeatherQuerySession> {
  return prisma.weatherQuerySession.create({
    data: {
      locationId: data.locationId,
      startDate: data.startDate,
      endDate: data.endDate,
      temperatureUnit: data.temperatureUnit as any,
    },
  });
}

export async function findSessionById(id: string): Promise<SessionWithRelations | null> {
  return prisma.weatherQuerySession.findFirst({
    where: { id, deletedAt: null },
    include: sessionWithRelations,
  });
}

export async function updateSessionAiSummary(
  id: string,
  aiSummary: string,
  aiModel: string,
): Promise<void> {
  await prisma.weatherQuerySession.update({
    where: { id },
    data: { aiSummary, aiModel },
  });
}

export async function listSessions(opts: {
  locationId?: string;
  page: number;
  limit: number;
}): Promise<{ items: SessionWithRelations[]; total: number }> {
  const where: Prisma.WeatherQuerySessionWhereInput = {
    deletedAt: null,
    ...(opts.locationId ? { locationId: opts.locationId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.weatherQuerySession.findMany({
      where,
      include: sessionWithRelations,
      orderBy: { createdAt: 'desc' },
      skip: (opts.page - 1) * opts.limit,
      take: opts.limit,
    }),
    prisma.weatherQuerySession.count({ where }),
  ]);

  return { items, total };
}

export async function softDeleteSession(id: string): Promise<void> {
  await prisma.$transaction([
    prisma.weatherRecord.updateMany({
      where: { sessionId: id },
      data: { deletedAt: new Date() },
    }),
    prisma.weatherQuerySession.update({
      where: { id },
      data: { deletedAt: new Date() },
    }),
  ]);
}

export async function findSessionsForExport(opts: {
  sessionId?: string;
  locationId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  dataSource?: string;
}): Promise<SessionWithRelations[]> {
  const where: Prisma.WeatherQuerySessionWhereInput = {
    deletedAt: null,
    ...(opts.sessionId ? { id: opts.sessionId } : {}),
    ...(opts.locationId ? { locationId: opts.locationId } : {}),
    ...(opts.dateFrom || opts.dateTo
      ? {
          startDate: {
            ...(opts.dateFrom ? { gte: opts.dateFrom } : {}),
            ...(opts.dateTo ? { lte: opts.dateTo } : {}),
          },
        }
      : {}),
  };

  // Build a dynamic records include so we can filter by dataSource when requested
  const recordsInclude = {
    where: {
      deletedAt: null,
      ...(opts.dataSource ? { dataSource: opts.dataSource as any } : {}),
    },
    orderBy: { targetDate: 'asc' as const },
  };

  return prisma.weatherQuerySession.findMany({
    where,
    include: { location: true, records: recordsInclude },
    orderBy: { startDate: 'asc' },
  });
}
