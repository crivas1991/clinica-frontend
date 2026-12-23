import "server-only";

import { notFound } from "next/navigation";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import type { AuthUser } from "@/features/auth/types";

/**
 * Clinical part (odontograms, oral assessment): doctors and admin; reception does not see it.
 * Who may edit each odontogram is decided by the API (own doctor, or admin) and comes as can_edit.
 */
export const CLINICAL_VIEW_PERMISSION = "clinical.view";

export function canViewClinical(user: AuthUser): boolean {
  return hasPermission(user, CLINICAL_VIEW_PERMISSION);
}

/** For everyone else the clinical pages do not exist (404). */
export async function requireClinicalReader(): Promise<{
  user: AuthUser;
  token: string;
}> {
  const user = await requireUser();
  if (!canViewClinical(user)) notFound();
  return { user, token: await requireToken() };
}
