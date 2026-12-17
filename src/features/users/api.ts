import "server-only";

import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import { branchOptionSchema, type BranchOption } from "@/features/auth/types";
import { apiFetch } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";

import { USERS_PERMISSION } from "./permissions";
import { userListSchema, userSchema, type User, type UserFilters, type UserList } from "./types";

/**
 * Users module guard: valid session, own password set and the users.manage permission.
 * Without the permission the module simply does not exist for that user (404).
 */
export async function requireUsersManager(): Promise<string> {
  const user = await requireUser();
  if (!hasPermission(user, USERS_PERMISSION)) notFound();
  return requireToken();
}

export async function listUsers(filters: UserFilters): Promise<UserList> {
  const token = await requireUsersManager();

  const query = new URLSearchParams();
  for (const key of ["q", "role", "status", "page"] as const) {
    const value = filters[key]?.trim();
    if (value) query.set(key, value);
  }

  return userListSchema.parse(await call(`/users${query.size ? `?${query}` : ""}`, token));
}

export async function getUser(id: string): Promise<User> {
  const token = await requireUsersManager();
  if (!/^\d+$/.test(id)) notFound();

  const { data } = z.object({ data: userSchema }).parse(await call(`/users/${id}`, token));
  return data;
}

/** Active branches, for the branch checkboxes of the user form. */
export async function listBranchOptions(): Promise<BranchOption[]> {
  const token = await requireToken();
  const { data } = z.object({ data: z.array(branchOptionSchema) }).parse(await call("/branches", token));
  return data;
}

async function call(path: string, token: string): Promise<unknown> {
  try {
    return await apiFetch<unknown>(path, { token });
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    if (error instanceof ApiError && (error.status === 404 || error.status === 403)) notFound();
    throw error;
  }
}
