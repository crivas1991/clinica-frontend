import "server-only";

import { notFound } from "next/navigation";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import type { AuthUser } from "@/features/auth/types";

/** Configuración module: admin only. */
export const SETTINGS_PERMISSION = "settings.manage";

export function canManageSettings(user: AuthUser): boolean {
  return hasPermission(user, SETTINGS_PERMISSION);
}

/** For everyone else the Configuración pages do not exist (404). */
export async function requireSettingsManager(): Promise<{
  user: AuthUser;
  token: string;
}> {
  const user = await requireUser();
  if (!canManageSettings(user)) notFound();
  return { user, token: await requireToken() };
}
