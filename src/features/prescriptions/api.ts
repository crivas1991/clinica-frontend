import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet } from "@/shared/api/server";

import {
  prescriptionListSchema,
  prescriptionSchema,
  type Prescription,
  type PrescriptionList,
} from "./types";

export async function listPrescriptions(
  token: string,
  patientId: string,
): Promise<PrescriptionList> {
  const { data } = z
    .object({ data: prescriptionListSchema })
    .parse(
      await apiGet(
        `/patients/${encodeURIComponent(patientId)}/prescriptions`,
        token,
      ),
    );
  return data;
}

export async function getPrescription(
  token: string,
  id: string,
): Promise<Prescription> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z
    .object({ data: prescriptionSchema })
    .parse(await apiGet(`/prescriptions/${id}`, token));
  return data;
}
