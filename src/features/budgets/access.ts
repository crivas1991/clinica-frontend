import "server-only";

import { notFound } from "next/navigation";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import type { AuthUser } from "@/features/auth/types";

/** Budgets and abonos: every role sees them (reception too). Who edits is decided by the API. */
export const BUDGETS_VIEW_PERMISSION = "budgets.view";

export function canViewBudgets(user: AuthUser): boolean {
  return hasPermission(user, BUDGETS_VIEW_PERMISSION);
}

export async function requireBudgetReader(): Promise<{
  user: AuthUser;
  token: string;
}> {
  const user = await requireUser();
  if (!canViewBudgets(user)) notFound();
  return { user, token: await requireToken() };
}
