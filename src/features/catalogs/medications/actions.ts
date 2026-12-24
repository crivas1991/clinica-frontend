"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import {
  FORBIDDEN_RESULT,
  fromZodError,
  type ActionResult,
} from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import {
  createMedicationSchema,
  toMedicationPayload,
  updateMedicationSchema,
} from "./schemas";

const LIST_PATH = "/catalogos/medicamentos";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createMedicationAction(
  input: unknown,
): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createMedicationSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(
    "/medications",
    "POST",
    toMedicationPayload(parsed.data),
    token,
    [LIST_PATH],
  );
}

export async function updateMedicationAction(
  id: unknown,
  input: unknown,
): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const itemId = z.number().int().positive().safeParse(id);
  if (!itemId.success) return { ok: false, message: "Medicamento no válido." };

  const parsed = updateMedicationSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(
    `/medications/${itemId.data}`,
    "PUT",
    toMedicationPayload(parsed.data),
    token,
    [LIST_PATH, `${LIST_PATH}/${itemId.data}`],
  );
}
