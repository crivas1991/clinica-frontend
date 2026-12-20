import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import type { CatalogListFilters } from "../components/CatalogFilters";

import { referralSourceListSchema, referralSourceSchema, type ReferralSource } from "./types";

export async function listReferralSources(token: string, { q, status, page }: CatalogListFilters) {
  return referralSourceListSchema.parse(await apiGet(`/referral-sources${toQueryString({ q, status, page })}`, token));
}

/** Active entries in order. */
export async function listReferralSourceOptions(token: string): Promise<ReferralSource[]> {
  const { data } = z.object({ data: z.array(referralSourceSchema) }).parse(await apiGet("/referral-sources/options", token));
  return data;
}

export async function getReferralSource(token: string, id: string): Promise<ReferralSource> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: referralSourceSchema }).parse(await apiGet(`/referral-sources/${id}`, token));
  return data;
}
