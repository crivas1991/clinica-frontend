import "server-only";

import { z } from "zod";

import { apiGet } from "@/shared/api/server";

import { patientSettingsSchema, type PatientSettings } from "./types";

export async function getPatientSettings(
  token: string,
): Promise<PatientSettings> {
  const { data } = z
    .object({ data: patientSettingsSchema })
    .parse(await apiGet("/settings/patients", token));
  return data;
}
