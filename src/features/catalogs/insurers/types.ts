import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** An insurer as returned by /api/v1/insurers. */
export const insurerSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone: z.string().nullable(),
  sort_order: z.number(),
  is_active: z.boolean(),
  updated_at: z.string().nullable(),
});

export type Insurer = z.infer<typeof insurerSchema>;

export const insurerListSchema = paginatedSchema(insurerSchema);
