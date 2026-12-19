import { z } from "zod";

import { branchOptionSchema } from "@/features/auth/types";
import { paginatedSchema } from "@/shared/api/pagination";

/** A room as returned by /api/v1/rooms. */
export const roomSchema = z.object({
  id: z.number(),
  name: z.string(),
  branch: branchOptionSchema,
  specialty: z.object({ id: z.number(), name: z.string() }).nullable(),
  icon: z.string(),
  sort_order: z.number(),
  is_active: z.boolean(),
  updated_at: z.string().nullable(),
});

export type Room = z.infer<typeof roomSchema>;

export const roomListSchema = paginatedSchema(roomSchema);

export type RoomList = z.infer<typeof roomListSchema>;

export type RoomFilters = { q?: string; status?: string; branch_id?: string; page?: string };
