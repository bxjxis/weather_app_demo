import { z } from 'zod';

export const YouTubeSearchSchema = z.object({
  locationId: z.string().uuid().optional(),
  q: z.string().min(1).max(200).optional(),
  maxResults: z.coerce.number().int().min(1).max(10).default(5),
});

export type YouTubeSearchInput = z.infer<typeof YouTubeSearchSchema>;
