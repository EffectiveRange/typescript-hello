import { UUID } from 'node:crypto';
import { z } from 'zod';

export const ServiceInfoSchema = z.object({
  uuid: z.uuid().transform((value) => value as UUID),
  name: z.string(),
  role: z.string(),
  urls: z.record(z.string(), z.string()),
  info: z.record(z.string(), z.string()).optional(),
  address: z.string().optional()
});

export const ServiceQuerySchema = z.object({
  name: z.string(),
  role: z.string()
});
