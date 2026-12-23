import "server-only";

import { z } from "zod";

import { apiGet } from "@/shared/api/server";

import {
  clinicalRecordRowSchema,
  clinicalRecordSchema,
  medicalBackgroundSchema,
  type ClinicalRecord,
  type ClinicalRecordRow,
  type MedicalBackground,
} from "./types";

const base = (patientId: string | number) =>
  `/patients/${encodeURIComponent(String(patientId))}`;

export async function getMedicalBackground(
  token: string,
  patientId: string | number,
): Promise<MedicalBackground> {
  const { data } = z
    .object({ data: medicalBackgroundSchema })
    .parse(await apiGet(`${base(patientId)}/medical-background`, token));
  return data;
}

/** "Historial clínico": one row per doctor, the current doctor's own first. */
export async function listClinicalRecords(
  token: string,
  patientId: string | number,
): Promise<ClinicalRecordRow[]> {
  const { data } = z
    .object({ data: z.array(clinicalRecordRowSchema) })
    .parse(await apiGet(`${base(patientId)}/clinical-records`, token));
  return data;
}

export async function getClinicalRecord(
  token: string,
  patientId: string | number,
  doctorId: number,
): Promise<ClinicalRecord> {
  const { data } = z
    .object({ data: clinicalRecordSchema })
    .parse(
      await apiGet(`${base(patientId)}/clinical-records/${doctorId}`, token),
    );
  return data;
}
