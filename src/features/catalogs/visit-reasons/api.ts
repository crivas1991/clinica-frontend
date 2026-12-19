import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import type { CatalogListFilters } from "../components/CatalogFilters";

import { visitReasonListSchema, visitReasonSchema, type VisitReason, type VisitReasonList } from "./types";

export async function listVisitReasons(token: string, { q, status, page }: CatalogListFilters): Promise<VisitReasonList> {
  return visitReasonListSchema.parse(await apiGet(`/visit-reasons${toQueryString({ q, status, page })}`, token));
}

/** Active visit reasons in order (selects). */
export async function listVisitReasonOptions(token: string): Promise<VisitReason[]> {
  const { data } = z.object({ data: z.array(visitReasonSchema) }).parse(await apiGet("/visit-reasons/options", token));
  return data;
}

export async function getVisitReason(token: string, id: string): Promise<VisitReason> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: visitReasonSchema }).parse(await apiGet(`/visit-reasons/${id}`, token));
  return data;
}
