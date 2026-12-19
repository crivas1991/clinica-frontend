import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** A visit reason as returned by /api/v1/visit-reasons. */
export const visitReasonSchema = z.object({
  id: z.number(),
  name: z.string(),
  sort_order: z.number(),
  is_active: z.boolean(),
  updated_at: z.string().nullable(),
});

export type VisitReason = z.infer<typeof visitReasonSchema>;

export const visitReasonListSchema = paginatedSchema(visitReasonSchema);

export type VisitReasonList = z.infer<typeof visitReasonListSchema>;
