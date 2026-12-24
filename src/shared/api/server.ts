import "server-only";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";

import { toActionError, type ActionResult } from "./action-result";
import { apiFetch } from "./client";
import { ApiError } from "./errors";

/**
 * GET for Server Components. 401 → session expired; 403/404 → the page does not exist for this
 * user (no hint about what exists).
 */
export async function apiGet(path: string, token: string): Promise<unknown> {
  try {
    return await apiFetch<unknown>(path, { token });
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    if (error instanceof ApiError && (error.status === 404 || error.status === 403)) notFound();
    throw error;
  }
}

/**
 * POST/PUT for Server Actions, returning a result the form can show. On success the given paths
 * are revalidated.
 */
export async function apiMutate(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body: unknown,
  token: string,
  revalidate: string[] = [],
): Promise<ActionResult> {
  try {
    await apiFetch(path, { method, body, token });
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    return toActionError(error);
  }
  for (const path of revalidate) revalidatePath(path);
  return { ok: true };
}

/**
 * Like apiMutate, but also returns the API's `data` (checked with the given schema), for actions
 * whose caller needs the result (e.g. the id of what was created).
 */
export async function apiMutateWithData<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH",
  body: unknown,
  token: string,
  schema: { parse: (value: unknown) => T },
  revalidate: string[] = [],
): Promise<ActionResult & { data?: T }> {
  let response: unknown;
  try {
    response = await apiFetch<unknown>(path, { method, body, token });
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    return toActionError(error);
  }
  for (const path of revalidate) revalidatePath(path);
  return { ok: true, data: schema.parse((response as { data?: unknown } | null)?.data) };
}

/** Builds "?a=1&b=2" from the non-empty values. */
export function toQueryString(params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const trimmed = value?.trim();
    if (trimmed) query.set(key, trimmed);
  }
  return query.size ? `?${query}` : "";
}
