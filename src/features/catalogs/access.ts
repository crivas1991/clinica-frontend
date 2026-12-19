import "server-only";

import { notFound } from "next/navigation";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import type { AuthUser } from "@/features/auth/types";

/** Permission (from the API) needed to create or change catalog entries. */
export const CATALOGS_PERMISSION = "catalogs.manage";

export function canManageCatalogs(user: AuthUser): boolean {
  return hasPermission(user, CATALOGS_PERMISSION);
}

/** Reading catalogs: any user with a valid session and their own password set. */
export async function requireCatalogReader(): Promise<{ user: AuthUser; token: string }> {
  const user = await requireUser();
  return { user, token: await requireToken() };
}

/** Create / edit screens: only with catalogs.manage; for everyone else they do not exist (404). */
export async function requireCatalogManager(): Promise<{ user: AuthUser; token: string }> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) notFound();
  return { user, token: await requireToken() };
}
