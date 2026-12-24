import "server-only";

import { z } from "zod";

import { apiGet } from "@/shared/api/server";

import { clinicProfileSchema, patientSettingsSchema, type ClinicProfile, type PatientSettings } from "./types";

export async function getPatientSettings(
  token: string,
): Promise<PatientSettings> {
  const { data } = z
    .object({ data: patientSettingsSchema })
    .parse(await apiGet("/settings/patients", token));
  return data;
}

export async function getClinicProfile(token: string): Promise<ClinicProfile> {
  const { data } = z.object({ data: clinicProfileSchema }).parse(await apiGet("/settings/clinic", token));
  return data;
}
