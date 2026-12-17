import { z } from "zod";

import { ROLES, roleRequiresBranches } from "@/shared/auth/roles";

/**
 * Same rules as the API (which validates again). Shared by the forms (React Hook Form) and the
 * Server Actions.
 */
const passwordRule = z
  .string()
  .min(10, "Debe tener al menos 10 caracteres.")
  .max(255)
  .regex(/\p{L}/u, "Debe contener al menos una letra.")
  .regex(/\d/, "Debe contener al menos un número.");

const userFields = {
  name: z.string().trim().min(3, "Ingrese el nombre completo.").max(150),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email("Correo no válido.")),
  role: z.enum(ROLES, { message: "Elija un rol." }),
  branch_ids: z.array(z.number().int().positive()),
};

function requireBranches<T extends { role: string; branch_ids: number[] }>(data: T, ctx: z.RefinementCtx) {
  if (roleRequiresBranches(data.role) && data.branch_ids.length === 0) {
    ctx.addIssue({ code: "custom", path: ["branch_ids"], message: "Asigne al menos una sucursal para este rol." });
  }
}

function passwordsMatch<T extends { password: string; password_confirmation: string }>(data: T, ctx: z.RefinementCtx) {
  if (data.password !== data.password_confirmation) {
    ctx.addIssue({ code: "custom", path: ["password_confirmation"], message: "La confirmación no coincide." });
  }
}

export const createUserSchema = z
  .object({
    ...userFields,
    password: passwordRule,
    password_confirmation: z.string(),
  })
  .superRefine((data, ctx) => {
    requireBranches(data, ctx);
    passwordsMatch(data, ctx);
  });

export type CreateUserValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = z
  .object({
    ...userFields,
    is_active: z.boolean(),
  })
  .superRefine(requireBranches);

export type UpdateUserValues = z.infer<typeof updateUserSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordRule,
    password_confirmation: z.string(),
  })
  .superRefine(passwordsMatch);

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
