import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** A referral source ("¿Cómo se enteró?") as returned by /api/v1/referral-sources. */
export const referralSourceSchema = z.object({
  id: z.number(),
  name: z.string(),
  sort_order: z.number(),
  is_default: z.boolean(),
  requires_detail: z.boolean(),
  is_active: z.boolean(),
  updated_at: z.string().nullable(),
});

export type ReferralSource = z.infer<typeof referralSourceSchema>;

export const referralSourceListSchema = paginatedSchema(referralSourceSchema);
