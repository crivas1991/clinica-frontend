"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { apiFetch } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";

import { getCurrentUser } from "./dal";
import { changePasswordSchema, loginSchema } from "./schemas";
import { createSession, deleteSession, getSessionToken } from "./session";
import { authUserSchema, loginResponseSchema, type FormState } from "./types";

const UNAVAILABLE = "El servicio no está disponible en este momento.";

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = String(formData.get("email") ?? "");

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values: { email } };
  }

  let mustChangePassword: boolean;
  try {
    const response = loginResponseSchema.parse(await apiFetch<unknown>("/auth/login", { method: "POST", body: parsed.data }));
    await createSession(response.token, response.expires_at);
    mustChangePassword = response.user.must_change_password;
  } catch (error) {
    return { message: loginErrorMessage(error), values: { email } };
  }

  redirect(mustChangePassword ? "/cambiar-contrasena" : safeNextPath(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  const token = await getSessionToken();
  if (token) {
    // Revoke on the API; even if it fails, the local session is removed.
    await apiFetch("/auth/logout", { method: "POST", token }).catch(() => undefined);
  }
  await deleteSession();
  redirect("/login");
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  // Server Actions are public endpoints: verify the session here, not only in the page.
  await getCurrentUser();
  const token = await getSessionToken();
  if (!token) redirect("/login");

  const parsed = changePasswordSchema.safeParse({
    current_password: formData.get("current_password"),
    password: formData.get("password"),
    password_confirmation: formData.get("password_confirmation"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  try {
    const { data } = await apiFetch<{ data: unknown }>("/auth/password", { method: "PUT", body: parsed.data, token });
    authUserSchema.parse(data);
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) redirect("/sesion/expirada");
    if (error instanceof ApiError && error.isValidation) return { fieldErrors: error.fieldErrors };
    if (error instanceof ApiError && error.isTooManyRequests) {
      return { message: "Demasiados intentos. Espere un momento e intente de nuevo." };
    }
    return { message: error instanceof ApiError ? error.message : UNAVAILABLE };
  }

  redirect("/");
}

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.isTooManyRequests) return "Demasiados intentos. Espere un minuto e intente de nuevo.";
    // Always the same message: never reveal whether the e-mail exists.
    if (error.isValidation) return "Credenciales incorrectas.";
  }
  return UNAVAILABLE;
}

/** Only same-site relative paths, to avoid open redirects (e.g. next=https://evil.example). */
function safeNextPath(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/";
}
