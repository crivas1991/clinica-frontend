import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** A document type as returned by /api/v1/document-types. */
export const documentTypeSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  format: z.string().nullable(),
  format_example: z.string().nullable(),
  sort_order: z.number(),
  is_active: z.boolean(),
  updated_at: z.string().nullable(),
});

export type DocumentType = z.infer<typeof documentTypeSchema>;

export const documentTypeListSchema = paginatedSchema(documentTypeSchema);
