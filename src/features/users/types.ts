import { z } from "zod";

import { branchOptionSchema } from "@/features/auth/types";
import { paginatedSchema } from "@/shared/api/pagination";

/** A user as returned by /api/v1/users (admin view). */
export const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  role: z.string().nullable(),
  is_active: z.boolean(),
  must_change_password: z.boolean(),
  last_login_at: z.string().nullable(),
  branches: z.array(branchOptionSchema).default([]),
  created_at: z.string().nullable(),
});

export type User = z.infer<typeof userSchema>;

export const userListSchema = paginatedSchema(userSchema);

export type UserList = z.infer<typeof userListSchema>;

/** Filters of the users list, as they appear in the URL. */
export type UserFilters = {
  q?: string;
  role?: string;
  status?: string;
  page?: string;
};
