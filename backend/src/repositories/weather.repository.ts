import { WeatherRecord, Prisma, WeatherDataSource } from '@prisma/client';
import { prisma } from '../config/database';

export type WeatherRecordWithLocation = Prisma.WeatherRecordGetPayload<{
  include: { location: true; session: true };
}>;

export async function createManyRecords(
  records: Prisma.WeatherRecordCreateManyInput[],
): Promise<void> {
  await prisma.weatherRecord.createMany({ data: records });
}

export async function findRecordById(id: string): Promise<WeatherRecordWithLocation | null> {
  return prisma.weatherRecord.findFirst({
    where: { id, deletedAt: null },
    include: { location: true, session: true },
  });
}

export async function listRecords(opts: {
  locationId?: string;
  sessionId?: string;
  dataSource?: WeatherDataSource;
  dateFrom?: Date;
  dateTo?: Date;
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}): Promise<{ items: WeatherRecordWithLocation[]; total: number }> {
  const where: Prisma.WeatherRecordWhereInput = {
    deletedAt: null,
    ...(opts.locationId ? { locationId: opts.locationId } : {}),
    ...(opts.sessionId ? { sessionId: opts.sessionId } : {}),
    ...(opts.dataSource ? { dataSource: opts.dataSource } : {}),
    ...(opts.dateFrom || opts.dateTo
      ? {
          targetDate: {
            ...(opts.dateFrom ? { gte: opts.dateFrom } : {}),
            ...(opts.dateTo ? { lte: opts.dateTo } : {}),
          },
        }
      : {}),
  };

  const orderBy: Prisma.WeatherRecordOrderByWithRelationInput = {
    [(opts.sortBy ?? 'targetDate') as string]: opts.sortOrder ?? 'desc',
  };

  const [items, total] = await Promise.all([
    prisma.weatherRecord.findMany({
      where,
      include: { location: true, session: true },
      orderBy,
      skip: (opts.page - 1) * opts.limit,
      take: opts.limit,
    }),
    prisma.weatherRecord.count({ where }),
  ]);

  return { items, total };
}

export async function updateRecordNotes(id: string, notes: string): Promise<WeatherRecord> {
  return prisma.weatherRecord.update({
    where: { id },
    data: { notes },
  });
}

export async function softDeleteRecord(id: string): Promise<WeatherRecord> {
  return prisma.weatherRecord.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
