import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { apiFetch } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";

import { getSessionToken } from "./session";
import { authUserSchema, type AuthUser } from "./types";

/**
 * Data Access Layer: the only place that decides who the current user is.
 * Every protected page, Server Action and Route Handler calls one of these functions; the
 * proxy's cookie check alone is never trusted. Memoized per request with React `cache`.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser> => {
  const token = await getSessionToken();
  if (!token) redirect("/login");

  try {
    const { data } = await apiFetch<{ data: unknown }>("/auth/me", { token });
    return authUserSchema.parse(data);
  } catch (error) {
    // Expired or revoked token: the cookie can only be removed in a Route Handler.
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    throw error;
  }
});

/** For the regular app: the user must already have set their own password. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (user.must_change_password) redirect("/cambiar-contrasena");
  return user;
}

/** Token for API calls made on behalf of the verified user. */
export async function requireToken(): Promise<string> {
  await requireUser();
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return token;
}

export function hasPermission(user: AuthUser, permission: string): boolean {
  return user.permissions.includes(permission);
}
