import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** A medication as returned by /api/v1/medications. */
export const medicationSchema = z.object({
  id: z.number(),
  name: z.string(),
  presentation: z.string().nullable(),
  display_name: z.string(),
  is_active: z.boolean(),
  created_by: z.string().nullable(),
  updated_at: z.string().nullable(),
});

export type Medication = z.infer<typeof medicationSchema>;

export const medicationListSchema = paginatedSchema(medicationSchema);
