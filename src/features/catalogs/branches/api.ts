import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { branchOptionSchema, type BranchOption } from "@/features/auth/types";
import { apiGet, toQueryString } from "@/shared/api/server";

import type { CatalogListFilters } from "../components/CatalogFilters";

import { branchListSchema, branchSchema, type Branch, type BranchList } from "./types";

export async function listBranches(token: string, { q, status, page }: CatalogListFilters): Promise<BranchList> {
  return branchListSchema.parse(await apiGet(`/branches${toQueryString({ q, status, page })}`, token));
}

export async function getBranch(token: string, id: string): Promise<Branch> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: branchSchema }).parse(await apiGet(`/branches/${id}`, token));
  return data;
}

/** Active branches, short form (selects and checkboxes). */
export async function listActiveBranchOptions(token: string): Promise<BranchOption[]> {
  const { data } = z.object({ data: z.array(branchOptionSchema) }).parse(await apiGet("/branches/options", token));
  return data;
}
