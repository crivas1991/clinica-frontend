import "server-only";

import { headers } from "next/headers";

import { serverEnv } from "@/shared/config/env";

import { ApiError } from "./errors";

type ApiRequest = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Sanctum token. Read from the httpOnly cookie on the server; never comes from the browser. */
  token?: string | null;
};

const GENERIC_ERROR = "No se pudo completar la operación. Intente de nuevo.";

/**
 * The single entry point to the clinic API (AGENTS.md). Server only: the token and the API URL
 * never reach the browser.
 */
export async function apiFetch<T>(path: string, { method = "GET", body, token }: ApiRequest = {}): Promise<T> {
  const { API_URL, API_TIMEOUT_MS } = serverEnv();

  const requestHeaders: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) requestHeaders["Content-Type"] = "application/json";
  if (token) requestHeaders.Authorization = `Bearer ${token}`;

  // Pass the real client IP so the API rate-limits per person, not per frontend server.
  const clientIp = await getClientIp();
  if (clientIp) requestHeaders["X-Forwarded-For"] = clientIp;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
  } catch {
    // Network error or timeout. Do not leak internal hostnames to the UI.
    throw new ApiError(503, "El servicio no está disponible en este momento.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof payload?.message === "string" && response.status < 500 ? payload.message : GENERIC_ERROR,
      payload?.errors ?? {},
      payload?.code,
      payload,
    );
  }

  return payload as T;
}

/** First address of X-Forwarded-For as set by Caddy (it overwrites what the client sends). */
async function getClientIp(): Promise<string | null> {
  try {
    const requestHeaders = await headers();
    const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || requestHeaders.get("x-real-ip") || null;
  } catch {
    return null; // Outside a request (e.g. build time).
  }
}
