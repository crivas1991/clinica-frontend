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
import { apiFetch } from "@/shared/api/client";
import { apiMutateWithData } from "@/shared/api/server";

import {
  medicationOptionSchema,
  prescriptionInputSchema,
  quickMedicationSchema,
  type MedicationOption,
} from "./types";

/*
 * Server Actions are public endpoints: verify session, permission and input every time. Only a
 * doctor issues recetas and quick-registers medications; the API enforces it.
 */

const idSchema = z.number().int().positive();

export async function issuePrescriptionAction(
  patientId: unknown,
  input: unknown,
): Promise<ActionResult & { data?: { id: number } }> {
  const user = await requireUser();
  if (!canViewClinical(user)) return FORBIDDEN_RESULT;
  const patient = idSchema.safeParse(patientId);
  if (!patient.success) return { ok: false, message: "Paciente no válido." };
  const parsed = prescriptionInputSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  // Branch where it is issued: the user's current branch (its address and phone go on the print).
  const branch = await getCurrentBranch(user);
  return apiMutateWithData(
    `/patients/${patient.data}/prescriptions`,
    "POST",
    { ...parsed.data, branch_id: branch?.id ?? null },
    await requireToken(),
    z.object({ id: z.number() }),
    [`/pacientes/${patient.data}/recetas`],
  );
}

/** Active medications matching the text, for the receta form. */
export async function searchMedicationsAction(
  query: unknown,
): Promise<MedicationOption[]> {
  const user = await requireUser();
  if (!canViewClinical(user)) return [];
  const q = z.string().trim().max(100).safeParse(query);
  if (!q.success) return [];
  try {
    const response = await apiFetch<unknown>(
      `/medications/options?q=${encodeURIComponent(q.data)}`,
      { token: await requireToken() },
    );
    return z.object({ data: z.array(medicationOptionSchema) }).parse(response)
      .data;
  } catch {
    return [];
  }
}

/** A doctor registers a medication that is not in the catalog yet. */
export async function quickRegisterMedicationAction(
  input: unknown,
): Promise<ActionResult & { data?: MedicationOption }> {
  const user = await requireUser();
  if (!canViewClinical(user)) return FORBIDDEN_RESULT;
  const parsed = quickMedicationSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutateWithData(
    "/medications",
    "POST",
    { name: parsed.data.name, presentation: parsed.data.presentation || null },
    await requireToken(),
    medicationOptionSchema,
    ["/catalogos/medicamentos"],
  );
}
