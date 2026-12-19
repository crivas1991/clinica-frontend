import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { hasPermission, requireToken, requireUser } from "@/features/auth/dal";
import { branchOptionSchema, type BranchOption } from "@/features/auth/types";
import { apiGet, toQueryString } from "@/shared/api/server";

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
  const { q, role, status, page } = filters;
  return userListSchema.parse(await apiGet(`/users${toQueryString({ q, role, status, page })}`, token));
}

export async function getUser(id: string): Promise<User> {
  const token = await requireUsersManager();
  if (!/^\d+$/.test(id)) notFound();

  const { data } = z.object({ data: userSchema }).parse(await apiGet(`/users/${id}`, token));
  return data;
}

/** Active branches, for the branch checkboxes of the user form. */
export async function listBranchOptions(): Promise<BranchOption[]> {
  const token = await requireToken();
  const { data } = z.object({ data: z.array(branchOptionSchema) }).parse(await apiGet("/branches/options", token));
  return data;
}
