"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { getCurrentBranch } from "@/features/branches/current-branch";
import { canViewClinical } from "@/features/odontogram/access";
import {
  FORBIDDEN_RESULT,
  fromZodError,
  type ActionResult,
} from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import {
  clinicalRecordInputSchema,
  medicalBackgroundInputSchema,
} from "./types";

const idSchema = z.number().int().positive();

/** Server Actions are public endpoints: verify session, permission and input every time. */
export async function saveMedicalBackgroundAction(
  patientId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!canViewClinical(user)) return FORBIDDEN_RESULT;
  const token = await requireToken();

  const patient = idSchema.safeParse(patientId);
  if (!patient.success) return { ok: false, message: "Paciente no válido." };
  const parsed = medicalBackgroundInputSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(
    `/patients/${patient.data}/medical-background`,
    "PUT",
    parsed.data,
    token,
    [
      `/pacientes/${patient.data}/antecedentes`,
      `/pacientes/${patient.data}/cuadro-clinico`,
      `/pacientes/${patient.data}/historial-clinico`,
    ],
  );
}

/** Whether this user may edit this doctor's cuadro clínico (own, or admin) is enforced by the API. */
export async function saveClinicalRecordAction(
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
  const parsed = clinicalRecordInputSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  // Branch where the cuadro clínico is opened: the user's current branch (the API checks access).
  const branch = await getCurrentBranch(user);

  return apiMutate(
    `/patients/${patient.data}/clinical-records/${doctor.data}`,
    "PUT",
    { ...parsed.data, branch_id: branch?.id ?? null },
    token,
    [
      `/pacientes/${patient.data}/cuadro-clinico`,
      `/pacientes/${patient.data}/historial-clinico`,
      `/pacientes/${patient.data}/odontograma/historial`,
    ],
  );
}
