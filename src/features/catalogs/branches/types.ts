import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** A branch as returned by /api/v1/branches. */
export const branchSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  phone: z.string().nullable(),
  is_active: z.boolean(),
  district: z.object({
    id: z.number(),
    name: z.string(),
    municipality: z.string(),
    department: z.object({ id: z.number(), name: z.string() }),
  }),
  users_count: z.number().optional(),
  updated_at: z.string().nullable(),
});

export type Branch = z.infer<typeof branchSchema>;

export const branchListSchema = paginatedSchema(branchSchema);

export type BranchList = z.infer<typeof branchListSchema>;
