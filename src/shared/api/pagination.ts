import { z } from "zod";

/** Laravel's paginated resource collection (`data` + `meta`). */
export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({
    data: z.array(item),
    meta: z.object({
      current_page: z.number(),
      last_page: z.number(),
      per_page: z.number(),
      total: z.number(),
      from: z.number().nullable(),
      to: z.number().nullable(),
    }),
  });
}

export type PaginationMeta = z.infer<ReturnType<typeof paginatedSchema>>["meta"];
