import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const CreateWeatherSchema = z
  .object({
    // Location: provide either a saved locationId OR raw lat/lon coordinates
    locationId: z.string().uuid('locationId must be a valid UUID').optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lon: z.coerce.number().min(-180).max(180).optional(),

    startDate: z.string().regex(dateRegex, 'startDate must be YYYY-MM-DD'),
    endDate: z.string().regex(dateRegex, 'endDate must be YYYY-MM-DD'),
    temperatureUnit: z.enum(['CELSIUS', 'FAHRENHEIT', 'KELVIN']).default('CELSIUS'),
  })
  .refine(
    (d) => d.locationId !== undefined || (d.lat !== undefined && d.lon !== undefined),
    { message: 'Provide either locationId (UUID) or both lat and lon' },
  );

export const UpdateNotesSchema = z.object({
  notes: z
    .string()
    .max(2000, 'Notes must be 2000 characters or fewer')
    .nullable()
    .default(null),
});

export const ListWeatherSchema = z.object({
  locationId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  dataSource: z.enum(['CURRENT', 'HISTORICAL', 'FORECAST']).optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['targetDate', 'fetchedAt']).default('targetDate'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const ListSessionsSchema = z.object({
  locationId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateWeatherInput = z.infer<typeof CreateWeatherSchema>;
export type UpdateNotesInput = z.infer<typeof UpdateNotesSchema>;
export type ListWeatherInput = z.infer<typeof ListWeatherSchema>;
export type ListSessionsInput = z.infer<typeof ListSessionsSchema>;
