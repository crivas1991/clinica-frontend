import "server-only";

import { notFound } from "next/navigation";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import type { AuthUser } from "@/features/auth/types";

/** Register and edit patient records (admin and recepcion). Doctors only read them. */
export const PATIENTS_PERMISSION = "patients.manage";

export function canManagePatients(user: AuthUser): boolean {
  return hasPermission(user, PATIENTS_PERMISSION);
}

/** Search and record pages: any user with a valid session. */
export async function requirePatientReader(): Promise<{ user: AuthUser; token: string }> {
  const user = await requireUser();
  return { user, token: await requireToken() };
}

/** Register / edit screens: only with patients.manage; for everyone else they do not exist. */
export async function requirePatientManager(): Promise<{ user: AuthUser; token: string }> {
  const user = await requireUser();
  if (!canManagePatients(user)) notFound();
  return { user, token: await requireToken() };
}
