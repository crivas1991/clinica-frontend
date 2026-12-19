"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createDoctorSchema, toDoctorPayload, updateDoctorSchema } from "./schemas";

const LIST_PATH = "/catalogos/medicos";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createDoctorAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createDoctorSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/doctors", "POST", toDoctorPayload(parsed.data), token, [LIST_PATH, "/catalogos/especialidades"]);
}

export async function updateDoctorAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const doctorId = z.number().int().positive().safeParse(id);
  if (!doctorId.success) return { ok: false, message: "Médico no válido." };

  const parsed = updateDoctorSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/doctors/${doctorId.data}`, "PUT", toDoctorPayload(parsed.data), token, [
    LIST_PATH,
    `${LIST_PATH}/${doctorId.data}`,
    "/catalogos/especialidades",
  ]);
}
