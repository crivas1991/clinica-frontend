import "server-only";

import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import {
  auditPageSchema,
  odontogramDoctorSchema,
  odontogramSchema,
  type Odontogram,
  type OdontogramDoctor,
} from "./types";

const base = (patientId: string | number) =>
  `/patients/${encodeURIComponent(String(patientId))}/odontograms`;

/** Doctors with an odontogram of the patient, the current user's own first. */
export async function listOdontograms(
  token: string,
  patientId: string | number,
): Promise<OdontogramDoctor[]> {
  const { data } = z
    .object({ data: z.array(odontogramDoctorSchema) })
    .parse(await apiGet(base(patientId), token));
  return data;
}

export async function getOdontogram(
  token: string,
  patientId: string | number,
  doctorId: number,
  view: "current" | "first" = "current",
): Promise<Odontogram> {
  const query = view === "first" ? "?view=first" : "";
  const { data } = z
    .object({ data: odontogramSchema })
    .parse(await apiGet(`${base(patientId)}/${doctorId}${query}`, token));
  return data;
}

export async function getOdontogramHistory(
  token: string,
  patientId: string | number,
  doctorId: number,
  page?: string,
) {
  return auditPageSchema.parse(
    await apiGet(
      `${base(patientId)}/${doctorId}/history${toQueryString({ page })}`,
      token,
    ),
  );
}
