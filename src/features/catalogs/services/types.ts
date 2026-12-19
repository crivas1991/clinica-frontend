import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** A service as returned by /api/v1/services. `price` is a string with 2 decimals ("35.50"). */
export const serviceSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  specialty: z.object({ id: z.number(), name: z.string() }).nullable(),
  description: z.string().nullable(),
  price: z.string(),
  duration_minutes: z.number(),
  is_active: z.boolean(),
  updated_at: z.string().nullable(),
});

export type Service = z.infer<typeof serviceSchema>;

export const serviceListSchema = paginatedSchema(serviceSchema);

export type ServiceList = z.infer<typeof serviceListSchema>;

export type ServiceFilters = { q?: string; status?: string; specialty_id?: string; page?: string };
