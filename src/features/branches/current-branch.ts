import "server-only";

import { cookies } from "next/headers";

import type { AuthUser, BranchOption } from "@/features/auth/types";
import { isSecureCookie } from "@/shared/auth/cookie-name";

const COOKIE = "clinica_branch";

/**
 * Branch the user is working in. The cookie only stores a preference: it is always checked
 * against the branches the API says the user can access, and the API checks again on each request.
 */
export async function getCurrentBranch(user: AuthUser): Promise<BranchOption | null> {
  const stored = Number((await cookies()).get(COOKIE)?.value);
  return user.branches.find((branch) => branch.id === stored) ?? user.branches[0] ?? null;
}

/** Only callable from Server Actions. */
export async function storeCurrentBranch(branchId: number): Promise<void> {
  (await cookies()).set(COOKIE, String(branchId), {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
