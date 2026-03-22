import { format } from 'date-fns';
import { recordsToCsv } from '../utils/csvTransformer';
import { recordsToMarkdown } from '../utils/markdownTransformer';
import { findSessionsForExport } from '../repositories/weatherQuery.repository';
import { SessionWithRelations } from '../repositories/weatherQuery.repository';

export type ExportFormat = 'csv' | 'json' | 'markdown';

export interface ExportResult {
  content: string;
  mimeType: string;
  filename: string;
}

export async function exportWeatherData(opts: {
  format: ExportFormat;
  sessionId?: string;
  locationId?: string;
  dateFrom?: string;
  dateTo?: string;
  dataSource?: string;
}): Promise<ExportResult> {
  const sessions = await findSessionsForExport({
    sessionId: opts.sessionId,
    locationId: opts.locationId,
    dateFrom: opts.dateFrom ? new Date(opts.dateFrom) : undefined,
    dateTo: opts.dateTo ? new Date(opts.dateTo) : undefined,
    dataSource: opts.dataSource,
  });

  const dateTag = format(new Date(), 'yyyy-MM-dd');

  switch (opts.format) {
    case 'csv':
      return exportCsv(sessions, dateTag);
    case 'json':
      return exportJson(sessions, dateTag);
    case 'markdown':
      return exportMarkdown(sessions, dateTag);
  }
}

function exportCsv(sessions: SessionWithRelations[], dateTag: string): ExportResult {
  const allRecords = sessions.flatMap((s) =>
    s.records.map((r) => ({ ...r, location: s.location, session: s })),
  );
  return {
    content: recordsToCsv(allRecords),
    mimeType: 'text/csv; charset=utf-8',
    filename: `weather-export-${dateTag}.csv`,
  };
}

function exportJson(sessions: SessionWithRelations[], dateTag: string): ExportResult {
  const data = {
    exportedAt: new Date().toISOString(),
    count: sessions.reduce((sum, s) => sum + s.records.length, 0),
    sessions: sessions.map((s) => ({
      id: s.id,
      location: {
        id: s.location.id,
        name: s.location.resolvedName,
        country: s.location.country,
        state: s.location.state,
        latitude: s.location.latitude,
        longitude: s.location.longitude,
      },
      startDate: s.startDate,
      endDate: s.endDate,
      temperatureUnit: s.temperatureUnit,
      aiSummary: s.aiSummary,
      createdAt: s.createdAt,
      records: s.records,
    })),
  };
  return {
    content: JSON.stringify(data, null, 2),
    mimeType: 'application/json; charset=utf-8',
    filename: `weather-export-${dateTag}.json`,
  };
}

function exportMarkdown(sessions: SessionWithRelations[], dateTag: string): ExportResult {
  return {
    content: recordsToMarkdown(sessions),
    mimeType: 'text/markdown; charset=utf-8',
    filename: `weather-export-${dateTag}.md`,
  };
}
