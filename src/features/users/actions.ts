"use server";

import { z } from "zod";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { USERS_PERMISSION } from "./permissions";
import { createUserSchema, resetPasswordSchema, updateUserSchema } from "./schemas";

/**
 * Server Actions are public endpoints: each one verifies the session and the permission again,
 * and validates its input, before calling the API (which also checks everything).
 */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!hasPermission(user, USERS_PERMISSION)) {
    return FORBIDDEN_RESULT;
  }
  return requireToken();
}

const idSchema = z.number().int().positive();

export async function createUserAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/users", "POST", parsed.data, token, ["/usuarios"]);
}

export async function updateUserAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const userId = idSchema.safeParse(id);
  const parsed = updateUserSchema.safeParse(input);
  if (!userId.success) return { ok: false, message: "Usuario no válido." };
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/users/${userId.data}`, "PUT", parsed.data, token, ["/usuarios", `/usuarios/${userId.data}`]);
}

export async function resetUserPasswordAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const userId = idSchema.safeParse(id);
  const parsed = resetPasswordSchema.safeParse(input);
  if (!userId.success) return { ok: false, message: "Usuario no válido." };
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/users/${userId.data}/password`, "PUT", parsed.data, token, [`/usuarios/${userId.data}`]);
}
