import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import type { CatalogListFilters } from "../components/CatalogFilters";

import { specialtyListSchema, specialtySchema, type Specialty, type SpecialtyList } from "./types";

export async function listSpecialties(token: string, { q, status, page }: CatalogListFilters): Promise<SpecialtyList> {
  return specialtyListSchema.parse(await apiGet(`/specialties${toQueryString({ q, status, page })}`, token));
}

/** Active specialties in form order (selects). */
export async function listSpecialtyOptions(token: string): Promise<Specialty[]> {
  const { data } = z.object({ data: z.array(specialtySchema) }).parse(await apiGet("/specialties/options", token));
  return data;
}

export async function getSpecialty(token: string, id: string): Promise<Specialty> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: specialtySchema }).parse(await apiGet(`/specialties/${id}`, token));
  return data;
}
