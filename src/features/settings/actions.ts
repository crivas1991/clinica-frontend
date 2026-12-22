"use server";

import { requireToken, requireUser } from "@/features/auth/dal";
import {
  FORBIDDEN_RESULT,
  fromZodError,
  type ActionResult,
} from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageSettings } from "./access";
import { patientSettingsSchema } from "./types";

/** Server Actions are public endpoints: verify session, permission and input every time. */
export async function updatePatientSettingsAction(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!canManageSettings(user)) return FORBIDDEN_RESULT;
  const token = await requireToken();

  const parsed = patientSettingsSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/settings/patients", "PUT", parsed.data, token, [
    "/configuracion/pacientes",
    "/pacientes",
  ]);
}
