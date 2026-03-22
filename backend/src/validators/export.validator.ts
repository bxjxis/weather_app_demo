import { z } from 'zod';

export const ExportSchema = z.object({
  format: z.enum(['csv', 'json', 'markdown']),
  sessionId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dataSource: z.enum(['CURRENT', 'HISTORICAL', 'FORECAST']).optional(),
});

export const MapsEmbedSchema = z.object({
  locationId: z.string().uuid().optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  zoom: z.coerce.number().int().min(1).max(21).default(12),
  mapType: z.enum(['roadmap', 'satellite', 'terrain']).default('roadmap'),
});

export type ExportInput = z.infer<typeof ExportSchema>;
export type MapsEmbedInput = z.infer<typeof MapsEmbedSchema>;
