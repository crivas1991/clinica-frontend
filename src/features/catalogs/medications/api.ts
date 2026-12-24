import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import type { CatalogListFilters } from "../components/CatalogFilters";

import {
  medicationListSchema,
  medicationSchema,
  type Medication,
} from "./types";

export async function listMedications(
  token: string,
  { q, status, page }: CatalogListFilters,
) {
  return medicationListSchema.parse(
    await apiGet(`/medications${toQueryString({ q, status, page })}`, token),
  );
}

export async function getMedication(
  token: string,
  id: string,
): Promise<Medication> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z
    .object({ data: medicationSchema })
    .parse(await apiGet(`/medications/${id}`, token));
  return data;
}
