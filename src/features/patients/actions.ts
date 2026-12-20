"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, toActionError, type ActionResult } from "@/shared/api/action-result";
import { apiFetch } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";

import { canManagePatients } from "./access";
import { patientPayloadSchema, referringDoctorSchema } from "./schemas";

const LIST_PATH = "/pacientes";

export type PatientActionResult = ActionResult & {
  /** Id of the saved record (to open it). */
  id?: number;
  /** 409: the document already belongs to this record. */
  existing?: { id: number; record_number: number; full_name: string };
};

const savedSchema = z.object({ data: z.object({ id: z.number() }) });
const duplicateSchema = z.object({ existing_patient: z.object({ id: z.number(), record_number: z.number(), full_name: z.string() }) });

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManagePatients(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

async function save(path: string, method: "POST" | "PUT", input: unknown, token: string): Promise<PatientActionResult> {
  const parsed = patientPayloadSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    const { data } = savedSchema.parse(await apiFetch(path, { method, body: parsed.data, token }));
    revalidatePath(LIST_PATH);
    revalidatePath(`${LIST_PATH}/${data.id}`);
    return { ok: true, id: data.id };
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    if (error instanceof ApiError && error.status === 409) {
      const duplicate = duplicateSchema.safeParse(error.payload);
      return {
        ok: false,
        message: error.message,
        fieldErrors: { document_number: [error.message] },
        existing: duplicate.success ? duplicate.data.existing_patient : undefined,
      };
    }
    return toActionError(error);
  }
}

export async function createPatientAction(input: unknown): Promise<PatientActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;
  return save("/patients", "POST", input, token);
}

export async function updatePatientAction(id: unknown, input: unknown): Promise<PatientActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const patientId = z.number().int().positive().safeParse(id);
  if (!patientId.success) return { ok: false, message: "Paciente no válido." };

  return save(`/patients/${patientId.data}`, "PUT", input, token);
}

export type ReferringDoctorResult = ActionResult & { doctor?: { id: number; full_name: string } };

/** "+" of "Referido por": creates an external doctor (permission doctors.refer). */
export async function createReferringDoctorAction(input: unknown): Promise<ReferringDoctorResult> {
  const user = await requireUser();
  if (!hasPermission(user, "doctors.refer")) return FORBIDDEN_RESULT;
  const token = await requireToken();

  const parsed = referringDoctorSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  try {
    const response = await apiFetch("/doctors/external", {
      method: "POST",
      body: { ...parsed.data, phone: parsed.data.phone || null },
      token,
    });
    const { data } = z.object({ data: z.object({ id: z.number(), full_name: z.string() }) }).parse(response);
    return { ok: true, doctor: data };
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    return toActionError(error);
  }
}
