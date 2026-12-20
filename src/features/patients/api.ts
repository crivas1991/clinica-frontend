import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import { doctorOptionSchema, patientFormOptionsSchema, patientListSchema, patientSchema, type DoctorOption, type Patient, type PatientFormOptions } from "./types";

export async function searchPatients(token: string, { q, page }: { q?: string; page?: string }) {
  return patientListSchema.parse(await apiGet(`/patients${toQueryString({ q, page })}`, token));
}

export async function getPatient(token: string, id: string): Promise<Patient> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: patientSchema }).parse(await apiGet(`/patients/${id}`, token));
  return data;
}

export async function getPatientFormOptions(token: string): Promise<PatientFormOptions> {
  const { data } = z.object({ data: patientFormOptionsSchema }).parse(await apiGet("/catalog-options", token));
  return data;
}

/** Active doctors (internal and external), for "Referido por" and the primary care doctors. */
export async function listDoctorOptions(token: string): Promise<DoctorOption[]> {
  const { data } = z.object({ data: z.array(doctorOptionSchema) }).parse(await apiGet("/doctors/options", token));
  return data;
}
