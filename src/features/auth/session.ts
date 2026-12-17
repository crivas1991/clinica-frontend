import "server-only";

import { cookies } from "next/headers";

import { isSecureCookie, sessionCookieName } from "@/shared/auth/cookie-name";

/**
 * The Sanctum token lives only in an httpOnly cookie (AGENTS.md, rules 1 and 2): JavaScript in the
 * browser cannot read it, and it is never passed to Client Components.
 */
export async function getSessionToken(): Promise<string | null> {
  return (await cookies()).get(sessionCookieName())?.value ?? null;
}

/** Only callable from Server Actions and Route Handlers. */
export async function createSession(token: string, expiresAt: string): Promise<void> {
  (await cookies()).set(sessionCookieName(), token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

/** Only callable from Server Actions and Route Handlers. */
export async function deleteSession(): Promise<void> {
  (await cookies()).delete(sessionCookieName());
}
