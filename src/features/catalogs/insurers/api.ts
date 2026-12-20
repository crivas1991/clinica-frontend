import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import type { CatalogListFilters } from "../components/CatalogFilters";

import { insurerListSchema, insurerSchema, type Insurer } from "./types";

export async function listInsurers(token: string, { q, status, page }: CatalogListFilters) {
  return insurerListSchema.parse(await apiGet(`/insurers${toQueryString({ q, status, page })}`, token));
}

/** Active entries in order. */
export async function listInsurerOptions(token: string): Promise<Insurer[]> {
  const { data } = z.object({ data: z.array(insurerSchema) }).parse(await apiGet("/insurers/options", token));
  return data;
}

export async function getInsurer(token: string, id: string): Promise<Insurer> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: insurerSchema }).parse(await apiGet(`/insurers/${id}`, token));
  return data;
}
