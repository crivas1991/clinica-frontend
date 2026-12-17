"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import { toActionError, type ActionResult } from "@/shared/api/action-result";
import { apiFetch } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";

import { USERS_PERMISSION } from "./permissions";
import { createUserSchema, resetPasswordSchema, updateUserSchema } from "./schemas";

/**
 * Server Actions are public endpoints: each one verifies the session and the permission again,
 * and validates its input, before calling the API (which also checks everything).
 */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!hasPermission(user, USERS_PERMISSION)) {
    return { ok: false, message: "No tiene permiso para realizar esta acción." };
  }
  return requireToken();
}

const idSchema = z.number().int().positive();

function invalid(error: z.ZodError): ActionResult {
  return { ok: false, message: "Revise los campos marcados.", fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]> };
}

async function send(path: string, method: "POST" | "PUT", body: unknown, token: string): Promise<ActionResult> {
  try {
    await apiFetch(path, { method, body, token });
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    return toActionError(error);
  }
  revalidatePath("/usuarios");
  return { ok: true };
}

export async function createUserAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  return send("/users", "POST", parsed.data, token);
}

export async function updateUserAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const userId = idSchema.safeParse(id);
  const parsed = updateUserSchema.safeParse(input);
  if (!userId.success) return { ok: false, message: "Usuario no válido." };
  if (!parsed.success) return invalid(parsed.error);

  const result = await send(`/users/${userId.data}`, "PUT", parsed.data, token);
  if (result.ok) revalidatePath(`/usuarios/${userId.data}`);
  return result;
}

export async function resetUserPasswordAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const userId = idSchema.safeParse(id);
  const parsed = resetPasswordSchema.safeParse(input);
  if (!userId.success) return { ok: false, message: "Usuario no válido." };
  if (!parsed.success) return invalid(parsed.error);

  return send(`/users/${userId.data}/password`, "PUT", parsed.data, token);
}
