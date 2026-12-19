"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createSpecialtySchema, updateSpecialtySchema } from "./schemas";

const LIST_PATH = "/catalogos/especialidades";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createSpecialtyAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createSpecialtySchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/specialties", "POST", parsed.data, token, [LIST_PATH]);
}

export async function updateSpecialtyAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const specialtyId = z.number().int().positive().safeParse(id);
  if (!specialtyId.success) return { ok: false, message: "Especialidad no válida." };

  const parsed = updateSpecialtySchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/specialties/${specialtyId.data}`, "PUT", parsed.data, token, [LIST_PATH, `${LIST_PATH}/${specialtyId.data}`]);
}
