"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import {
  FORBIDDEN_RESULT,
  fromZodError,
  type ActionResult,
} from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canViewClinical } from "./access";
import { odontogramInputSchema } from "./types";

const idSchema = z.number().int().positive();

/**
 * Server Actions are public endpoints: verify session, permission and input every time. Whether
 * this user may edit this doctor's odontogram (own, or admin) is enforced by the API.
 */
export async function saveOdontogramAction(
  patientId: unknown,
  doctorId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!canViewClinical(user)) return FORBIDDEN_RESULT;
  const token = await requireToken();

  const patient = idSchema.safeParse(patientId);
  const doctor = idSchema.safeParse(doctorId);
  if (!patient.success || !doctor.success)
    return { ok: false, message: "Datos no válidos." };
  const parsed = odontogramInputSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(
    `/patients/${patient.data}/odontograms/${doctor.data}`,
    "PUT",
    parsed.data,
    token,
    [
      `/pacientes/${patient.data}`,
      `/pacientes/${patient.data}/odontograma`,
      `/pacientes/${patient.data}/odontograma/historial`,
    ],
  );
}
