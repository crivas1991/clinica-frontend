import { z } from "zod";

/** Short branch shape used by selects and the header switcher. */
export const branchOptionSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
});

export type BranchOption = z.infer<typeof branchOptionSchema>;

/** Authenticated user as returned by GET /api/v1/auth/me (data) and POST /auth/login (user). */
export const authUserSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  must_change_password: z.boolean(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
  /** Branches the user can work in (every active branch for an admin). */
  branches: z.array(branchOptionSchema),
});

export type AuthUser = z.infer<typeof authUserSchema>;

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  expires_at: z.iso.datetime({ offset: true }),
  user: authUserSchema,
});

/** State returned by form Server Actions to `useActionState`. Never includes passwords. */
export type FormState = {
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};
