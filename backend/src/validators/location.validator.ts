import { z } from 'zod';

export const SearchLocationSchema = z.object({
  q: z.string().min(1, 'Query is required').max(200),
  limit: z.coerce.number().int().min(1).max(10).default(5),
});

export type SearchLocationInput = z.infer<typeof SearchLocationSchema>;
