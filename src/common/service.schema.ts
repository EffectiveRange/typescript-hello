import { UUID } from 'node:crypto';
import { z } from 'zod';

const OPTIONAL_FIELDS = ['info', 'address'];

const omitNullOptionals = (value: unknown): unknown => {
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  const copy: Record<string, unknown> = { ...value };
  for (const field of OPTIONAL_FIELDS) {
    if (copy[field] === null) {
      delete copy[field];
    }
  }
  return copy;
};

const ServiceInfoObjectSchema = z.object({
  uuid: z.uuid().transform((value) => value as UUID),
  name: z.string(),
  role: z.string(),
  urls: z.record(z.string(), z.string()),
  info: z.record(z.string(), z.any()).optional(),
  address: z.string().optional()
});

export const ServiceInfoSchema = z.preprocess(omitNullOptionals, ServiceInfoObjectSchema);

export const ServiceQuerySchema = z.object({
  name: z.string(),
  role: z.string()
});
