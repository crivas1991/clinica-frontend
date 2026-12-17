import "server-only";

import { z } from "zod";

/**
 * Server-only configuration, validated once. Nothing here may use the NEXT_PUBLIC_ prefix:
 * that would ship the value to the browser (AGENTS.md, rule 2).
 */
const schema = z.object({
  API_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
  API_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
});

let cached: z.infer<typeof schema> | undefined;

export function serverEnv() {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      // Names only, never values.
      const fields = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
      throw new Error(`Invalid server configuration: ${fields}`);
    }
    cached = parsed.data;
  }
  return cached;
}
