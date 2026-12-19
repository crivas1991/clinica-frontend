import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** A specialty as returned by /api/v1/specialties. */
export const specialtySchema = z.object({
  id: z.number(),
  name: z.string(),
  is_primary_care: z.boolean(),
  sort_order: z.number(),
  is_active: z.boolean(),
  doctors_count: z.number().optional(),
  updated_at: z.string().nullable(),
});

export type Specialty = z.infer<typeof specialtySchema>;

export const specialtyListSchema = paginatedSchema(specialtySchema);

export type SpecialtyList = z.infer<typeof specialtyListSchema>;
